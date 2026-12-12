"""Worker próprio do Sonora: ACE-Step 1.5 na Modal (GPU serverless).

Desenho:
- GPU A10 24GB, min_containers=0 (scale-to-zero): só usa GPU enquanto gera.
- Código oficial ACE-Step 1.5 v0.1.6 instalado a partir do GitHub; o pacote
  não é publicado no PyPI com o nome ``acestep``.
- Pesos no Volume persistente ``sonora-ace-checkpoints``. O modelo principal
  traz VAE, encoder e LM 1.7B; o DiT XL turbo é baixado separadamente.
- Contrato HTTP consumido por api/_lib/music/providers/modal.js:
    POST /submit {input} -> {job_id, status:"queued"}
    GET  /status/{job_id} -> {status, progress?, result?, error?}
  Autenticação: bearer token compartilhado (secret SONORA_MODAL_TOKEN).
- Jobs guardados em modal.Dict com expiração lógica de 24h.
"""

import base64
import os
import time
import uuid
from pathlib import Path

import modal

APP_NAME = "sonora-ace-step"
ACE_STEP_ROOT = "/opt/ace-step"
MODEL_CONFIG = os.environ.get("SONORA_ACE_CONFIG", "acestep-v15-xl-turbo")
LM_CONFIG = os.environ.get("SONORA_ACE_LM", "acestep-5Hz-lm-1.7B")
CHECKPOINTS_DIR = f"{ACE_STEP_ROOT}/checkpoints"

# O exemplo oficial da Modal para ACE-Step 1.5 usa CUDA 13 + Python 3.12 e
# instala o repositório local com uv, porque o projeto depende do pacote
# local nano-vllm e de builds CUDA específicos do PyTorch.
gpu_image = (
    modal.Image.from_registry(
        "nvidia/cuda:13.0.0-cudnn-devel-ubuntu22.04", add_python="3.12"
    )
    .apt_install("git", "ffmpeg")
    .run_commands(
        "git clone --branch v0.1.6 --depth 1 "
        "https://github.com/ace-step/ACE-Step-1.5.git /opt/ace-step"
    )
    .uv_pip_install(
        "/opt/ace-step",
        "hf_transfer==0.1.9",
        "torchcodec==0.10.0",
        "torch~=2.10.0",
    )
    .env(
        {
            "ACESTEP_PROJECT_ROOT": ACE_STEP_ROOT,
            "HF_HUB_ENABLE_HF_TRANSFER": "1",
        }
    )
    .entrypoint([])
)

# A API HTTP não precisa carregar PyTorch/ACE-Step: imagem leve separada.
web_image = modal.Image.debian_slim(python_version="3.12").uv_pip_install(
    "fastapi[standard]==0.115.4"
)

app = modal.App(APP_NAME)
checkpoints = modal.Volume.from_name("sonora-ace-checkpoints", create_if_missing=True)
jobs = modal.Dict.from_name("sonora-ace-jobs", create_if_missing=True)
auth_secret = modal.Secret.from_name("sonora-modal-token")


def _ensure_models() -> None:
    """Baixa os pesos uma única vez para o Volume persistente."""
    from acestep.model_downloader import ensure_dit_model, ensure_lm_model, ensure_main_model

    checkpoints_path = Path(CHECKPOINTS_DIR)
    checkpoints_path.mkdir(parents=True, exist_ok=True)

    ok, message = ensure_main_model(checkpoints_dir=checkpoints_path)
    if not ok:
        raise RuntimeError(f"Falha ao baixar o modelo principal ACE-Step: {message}")

    if MODEL_CONFIG != "acestep-v15-turbo":
        ok, message = ensure_dit_model(MODEL_CONFIG, checkpoints_dir=checkpoints_path)
        if not ok:
            raise RuntimeError(f"Falha ao baixar o DiT {MODEL_CONFIG}: {message}")

    ok, message = ensure_lm_model(LM_CONFIG, checkpoints_dir=checkpoints_path)
    if not ok:
        raise RuntimeError(f"Falha ao baixar o LM {LM_CONFIG}: {message}")

    checkpoints.commit()


def _load_pipeline():
    """Carrega DiT + LM uma vez por contêiner quente."""
    from acestep.handler import AceStepHandler
    from acestep.llm_inference import LLMHandler

    _ensure_models()

    dit = AceStepHandler()
    status, ok = dit.initialize_service(
        project_root=ACE_STEP_ROOT,
        config_path=MODEL_CONFIG,
        device="cuda",
        use_flash_attention=False,
    )
    if not ok:
        raise RuntimeError(f"Falha ao inicializar o DiT {MODEL_CONFIG}: {status}")

    llm = LLMHandler()
    status, ok = llm.initialize(
        checkpoint_dir=CHECKPOINTS_DIR,
        lm_model_path=LM_CONFIG,
        backend="vllm",
        device="cuda",
    )
    if not ok:
        raise RuntimeError(f"Falha ao inicializar o LM {LM_CONFIG}: {status}")

    checkpoints.commit()
    return dit, llm


@app.cls(
    gpu="A10",
    image=gpu_image,
    volumes={CHECKPOINTS_DIR: checkpoints},
    min_containers=0,
    scaledown_window=30,
    timeout=1800,
)
class AceStepWorker:
    @modal.enter()
    def load(self):
        self.dit, self.llm = _load_pipeline()

    @modal.method()
    def generate(self, job_id: str, payload: dict) -> None:
        from acestep.inference import GenerationConfig, GenerationParams, generate_music

        created_at = jobs.get(job_id, {}).get("created_at", time.time())
        jobs[job_id] = {"status": "generating", "created_at": created_at}
        try:
            caption = ", ".join(
                part for part in [payload.get("genreHint"), payload.get("prompt")] if part
            ) or "pop brasileiro, voz expressiva"
            seed = int(payload.get("seed") or 0)
            params = GenerationParams(
                task_type="text2music",
                caption=caption,
                lyrics="" if payload.get("instrumental") else (payload.get("lyrics") or ""),
                instrumental=bool(payload.get("instrumental")),
                vocal_language=payload.get("language") or "pt",
                duration=float(payload.get("durationSeconds") or 90),
                inference_steps=8,
                guidance_scale=3.0,
                seed=seed,
                bpm=int(payload.get("tempoHint") or 0) or None,
                keyscale=payload.get("keyHint") or "",
                thinking=True,
            )
            config = GenerationConfig(
                batch_size=1,
                audio_format="wav",
                seeds=[seed],
                use_random_seed=False,
            )
            result = generate_music(
                self.dit,
                self.llm,
                params,
                config,
                save_dir="/tmp/sonora-output",
            )
            if not result.success or not result.audios:
                raise RuntimeError(result.error or "ACE-Step não devolveu áudio")

            audio_path = result.audios[0]["path"]
            with open(audio_path, "rb") as fh:
                audio_b64 = base64.b64encode(fh.read()).decode("ascii")
            jobs[job_id] = {
                "status": "done",
                "created_at": created_at,
                "result": {
                    "audio_base64": audio_b64,
                    "mime_type": "audio/wav",
                    "seed": seed,
                    "duration_seconds": params.duration,
                    "model": f"ace-step-1.5 ({MODEL_CONFIG})",
                },
            }
        except Exception as exc:  # noqa: BLE001 - erro vira estado do job
            jobs[job_id] = {
                "status": "error",
                "created_at": created_at,
                "error": f"Falha na geração: {exc}",
            }


@app.function(image=web_image, secrets=[auth_secret], timeout=60)
@modal.asgi_app(label="sonora-ace")
def web():
    from fastapi import FastAPI, Header, HTTPException

    api = FastAPI()

    def authorize(authorization: str) -> None:
        expected = os.environ.get("SONORA_MODAL_TOKEN", "")
        if not expected or authorization != f"Bearer {expected}":
            raise HTTPException(status_code=401, detail="unauthorized")

    @api.post("/submit")
    def submit(payload: dict, authorization: str = Header(default="")):
        authorize(authorization)
        job_id = uuid.uuid4().hex
        jobs[job_id] = {"status": "queued", "created_at": time.time()}
        AceStepWorker().generate.spawn(job_id, payload.get("input") or {})
        return {"job_id": job_id, "status": "queued"}

    @api.get("/status/{job_id}")
    def status(job_id: str, authorization: str = Header(default="")):
        authorize(authorization)
        job = jobs.get(job_id)
        if not job or time.time() - job.get("created_at", 0) > 24 * 60 * 60:
            raise HTTPException(status_code=404, detail="job not found or expired")
        return job

    return api
