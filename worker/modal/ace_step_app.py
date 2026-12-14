"""Worker próprio do Sonora: ACE-Step 1.5 na Modal (GPU serverless).

Estado: PROTÓTIPO pronto para o primeiro deploy — ainda NÃO foi executado,
porque criar a conta Modal e cadastrar cartão exige aprovação do dono.
Na ativação, validar: versão do pacote `acestep`, nomes dos checkpoints,
assinatura de GenerationParams/generate_music e tempo/custo reais por música
(ver docs/sonora-infra.md, critério de pronto).

Desenho:
- GPU A10 24GB, min_containers=0 (scale-to-zero), scaledown curto: só paga
  enquanto gera. O plano Starter da Modal inclui US$ 30/mês de crédito,
  que nas premissas do documento cobre >1.000 músicas/mês; configurar o
  teto de orçamento do workspace em US$ 30 para nunca passar do gratuito
  sem decisão explícita.
- Pesos em Volume persistente (não baixar ~5-10GB a cada cold start).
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

import modal

APP_NAME = "sonora-ace-step"
MODEL_CONFIG = os.environ.get("SONORA_ACE_CONFIG", "acestep-v15-xl-turbo")
LM_CONFIG = os.environ.get("SONORA_ACE_LM", "acestep-5Hz-lm-1.7B")
CHECKPOINTS_DIR = "/checkpoints"

image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("git", "ffmpeg")
    .pip_install("acestep", "fastapi[standard]")
    .env({"ACESTEP_CHECKPOINTS_DIR": CHECKPOINTS_DIR})
)

app = modal.App(APP_NAME, image=image)
checkpoints = modal.Volume.from_name("sonora-ace-checkpoints", create_if_missing=True)
jobs = modal.Dict.from_name("sonora-ace-jobs", create_if_missing=True)
auth_secret = modal.Secret.from_name("sonora-modal-token")


def _load_pipeline():
    """Carrega DiT + LM uma vez por contêiner quente."""
    from acestep.handler import AceStepHandler
    from acestep.llm_inference import LLMHandler

    dit = AceStepHandler()
    _, ok = dit.initialize_service(
        project_root=CHECKPOINTS_DIR,
        config_path=MODEL_CONFIG,
        device="cuda",
        use_flash_attention=False,
    )
    if not ok:
        raise RuntimeError(f"Falha ao inicializar o DiT {MODEL_CONFIG}")
    llm = LLMHandler()
    llm.initialize(
        checkpoint_dir=CHECKPOINTS_DIR,
        lm_model_path=LM_CONFIG,
        backend="pt",
        device="cuda",
    )
    return dit, llm


@app.cls(
    gpu="A10",
    volumes={CHECKPOINTS_DIR: checkpoints},
    min_containers=0,
    scaledown_window=5,
    timeout=600,
)
class AceStepWorker:
    @modal.enter()
    def load(self):
        self.dit, self.llm = _load_pipeline()
        checkpoints.commit()

    @modal.method()
    def generate(self, job_id: str, payload: dict) -> None:
        from acestep.inference import GenerationConfig, GenerationParams, generate_music

        jobs[job_id] = {"status": "generating", "created_at": time.time()}
        try:
            caption = ", ".join(
                part for part in [payload.get("genreHint"), payload.get("prompt")] if part
            ) or "pop brasileiro, voz expressiva"
            params = GenerationParams(
                task_type="text2music",
                caption=caption,
                lyrics="" if payload.get("instrumental") else (payload.get("lyrics") or ""),
                vocal_language=payload.get("language") or "pt",
                duration=float(payload.get("durationSeconds") or 90),
                # Turbo destilado: 8 passos é o regime de treino.
                inference_steps=8,
                # Turbo não usa CFG; guidance alto degrada a voz.
                guidance_scale=0.0,
                shift=3.0,
                instrumental=bool(payload.get("instrumental")),
                # Sem isto o planejador reescreve o caption e pode
                # transformar o pedido cantado em instrumental.
                use_cot_caption=False,
                use_cot_language=False,
                seed=int(payload.get("seed") or 0),
                bpm=int(payload.get("tempoHint") or 0) or None,
                keyscale=payload.get("keyHint") or None,
                thinking=True,
            )
            config = GenerationConfig(batch_size=1, audio_format="wav")
            result = generate_music(self.dit, self.llm, params, config)
            audio_path = result.audios[0]["path"]
            with open(audio_path, "rb") as fh:
                audio_b64 = base64.b64encode(fh.read()).decode("ascii")
            jobs[job_id] = {
                "status": "done",
                "created_at": time.time(),
                "result": {
                    "audio_base64": audio_b64,
                    "mime_type": "audio/wav",
                    "seed": params.seed,
                    "duration_seconds": params.duration,
                    "model": f"ace-step-1.5 ({MODEL_CONFIG})",
                },
            }
        except Exception as exc:  # noqa: BLE001 - erro vira estado do job
            jobs[job_id] = {
                "status": "error",
                "created_at": time.time(),
                "error": f"Falha na geração: {exc}",
            }


@app.function(secrets=[auth_secret], timeout=60)
@modal.asgi_app(label="sonora-ace")
def web():
    from fastapi import FastAPI, Header, HTTPException

    api = FastAPI()

    def authorize(authorization: str) -> None:
        expected = os.environ.get("SONORA_MODAL_TOKEN", "")
        if expected and authorization != f"Bearer {expected}":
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
