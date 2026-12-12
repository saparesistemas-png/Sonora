# Sonora — infraestrutura própria de geração (item 2 do plano)

Documento de decisão, 12/12/2026. Preços em USD, sem câmbio/impostos, de fontes
públicas consultadas nesta data; mudam com o tempo. Nenhuma conta foi criada e
nada foi contratado para escrever este documento.

## Recomendação única

**Modal (GPU A10 24GB, scale-to-zero) rodando ACE-Step 1.5 em código nosso,
chamada pelas funções da Vercel — começando pelo crédito gratuito.**

- O plano Starter da Modal custa US$ 0/mês e inclui **US$ 30/mês de crédito
  recorrente** de computação (exige cartão cadastrado, mesmo dentro do
  crédito). Nas premissas abaixo, isso cobre **mais de 1.000 músicas/mês sem
  pagar nada**.
- Configurar o **teto de orçamento do workspace em US$ 30**: quando o crédito
  acabar, a geração para em vez de cobrar — e o Sonora volta automaticamente
  para o fallback gratuito (Space do Hugging Face) pela camada de provedor.
- Pago só vira escala: acima de ~1.600 músicas/mês, o excedente custa
  ~US$ 0,018/música (A10), sem custo fixo.
- Contingência pronta no código: RunPod Serverless (pool 24GB,
  ~US$ 0,013/música, sem crédito gratuito) com a mesma lógica em Docker.
- O código já está neste repositório: camada de provedor
  (`api/_lib/music/`), fila com estados (`api/music/jobs.js`) e o worker
  (`worker/modal/ace_step_app.py`, protótipo a validar no primeiro deploy).

## GPU grátis existe? Sim — mas só uma sustenta produto

| Caminho gratuito | O que dá | Serve como motor do Sonora? |
|---|---|---|
| **Modal Starter** | US$ 30/mês de crédito recorrente, GPU serverless com endpoint próprio, scale-to-zero, fila via nosso código. Exige cartão cadastrado. | **Sim.** É API chamável pelo app, com latência de produto. ~1.600 músicas/mês nas premissas abaixo. |
| Hugging Face ZeroGPU (Space próprio) | Conta gratuita em boa situação pode hospedar até 2 Spaces ZeroGPU; cota de **5 min de GPU/dia por conta chamadora** (2 min sem login; 40 min no PRO de US$ 9/mês). | Só como vitrine/fallback. Se o app chamar com o token do dono, são 5 min/dia no total (~10–30 músicas/dia no melhor caso, fila compartilhada). É a mesma natureza da fila gratuita atual, só que com Space nosso. |
| Kaggle Notebooks | ~30 GPU-horas/semana (2× T4), sessões de até 12h, sem cartão. | Não. É notebook interativo, sem API de produção, sessão expira e os termos são para estudo/competição. Ótimo para treinar LoRA da Cult em lote, não para atender o app. |
| Google Colab gratuito | T4 quando disponível, limites não publicados, sessão de até 12h. | Não, pelos mesmos motivos do Kaggle, com menos previsibilidade. |
| Lightning AI | Studio de CPU gratuito (reinicia a cada 4h) e créditos iniciais incertos/únicos (páginas divergem; não é crédito mensal garantido). GPU paga por segundo a partir de US$ 0,55/h (T4). | Não como base gratuita. É máquina de trabalho, não endpoint serverless scale-to-zero. |

Conclusão: o caminho gratuito viável de verdade é o **crédito recorrente da
Modal**. Kaggle/Colab entram no plano como bancada gratuita de experimentos e
treino de LoRA; ZeroGPU próprio pode ser um segundo fallback no futuro.

## Premissas de custo (explícitas)

- Música de 60–90s, ACE-Step 1.5 turbo (8 passos). O projeto afirma
  <10s/música numa RTX 3090; hospedagens públicas mostram latência de parede
  maior (média ~32s num benchmark de dez/2026).
- **Cenário isolado (baixo volume, cold start por música): 60s de GPU
  faturável** = carga do modelo (~30–40s) + geração (~15s) + idle curto.
  **Cenário quente (rajada): ~20s faturáveis.** Tabelas usam 60s.
- Pesos em Volume/snapshot, nunca baixados a cada cold start.

## Provedores GPU serverless comparados (custo por música, 60s faturáveis)

| Provedor / GPU | Tarifa | US$/música | Observações |
|---|---|---|---|
| **Modal A10 24GB** | ~US$ 1,10/h total | **0,018** | **US$ 30/mês de crédito no Starter**; Python sem Docker próprio; cold start de contêiner ~1s + carga do modelo |
| Modal L4 24GB | ~US$ 0,85/h | 0,014 | Mais lenta que a A10; alternativa se o custo apertar |
| RunPod pool 24GB (L4/A5000/3090) | US$ 0,75/h flex | 0,013 | Docker nosso + fila; sem crédito gratuito; créditos pré-pagos |
| RunPod RTX 4090 | US$ 1,34/h flex | 0,022 | Mais rápida; desnecessária p/ turbo |
| Beam RTX 4090 | ~US$ 1,23/h c/ CPU/RAM | 0,021 | `keep_warm` padrão de 180s precisa ser reduzido; empresa menor |
| Salad RTX 3090 | US$ 0,20/h | 0,003 | GPUs de consumidores: cold start de minutos, nó pode cair; lote, não interativo |
| Vast.ai 3090/4090 | ~US$ 0,21–0,51/h (mercado) | 0,004–0,009 | Preço/qualidade variam por host; menos previsível |
| Replicate (modelo público ACE-Step) | por execução | 0,13–0,14 | ~135–143s típicos; serve p/ testar qualidade, não como motor |
| fal.ai (ACE-Step pronto) | US$ 0,0002–0,0003/s de áudio | 0,015–0,023 (75s) | API pronta de terceiro; boa ponte/fallback, contra a estratégia de ferramenta própria |

Cenários mensais (60s faturáveis/música):

| Cenário | Modal A10 bruto | Modal após crédito US$ 30 | RunPod 24GB | Lyria 3.5 | ElevenLabs via Vercel |
|---|---|---|---|---|---|
| 50 músicas/mês | US$ 0,92 | **US$ 0** | US$ 0,63 | US$ 4,00 | US$ 9,38 |
| 200/mês | US$ 3,67 | **US$ 0** | US$ 2,50 | US$ 16,00 | US$ 37,50 |
| 1.000/mês | US$ 18,35 | **US$ 0** | US$ 12,50 | US$ 80,00 | US$ 187,50 |

Em rajadas (worker quente), Modal/RunPod caem para ~1/3. Quando o crédito da
Modal acabar no mês: com o teto de orçamento em US$ 30, nada é cobrado; a
camada de provedor volta para o Space gratuito até o crédito renovar — ou o
dono decide pagar o excedente (~US$ 0,018/música) removendo o teto.

Riscos: cartão brasileiro pode ser recusado (testar no cadastro); cobrança em
USD (IOF/câmbio à parte); crédito gratuito pode mudar de regra — por isso o
fallback e a contingência RunPod existem no código.

## E usar Wix ou Vercel como provedor?

- **Vercel: orquestração sim, GPU não.** Funções são CPU-only em nenhum plano
  (2–4GB RAM, bundle até 250MB, payload 4,5MB); pesos de 5–10GB não cabem e
  CPU geraria em dezenas de minutos, se coubesse. A Vercel continua sendo a
  casa do Sonora: front, API de fila/orquestração, DNS e, no futuro, Blob para
  os áudios. Via **AI Gateway** ela vende modelo de música pronto
  (ElevenLabs Music, US$ 0,15/min = US$ 0,15–0,225/música) sem conta nova —
  único caminho "só Vercel", mas modelo fechado e ~10× o custo do ACE-Step
  próprio. Não há ACE-Step nem Lyria no catálogo do AI Gateway nesta data.
- **Wix: nenhum papel na geração.** Backend Velo tem 400–600MB de RAM,
  1–2 vCPU, timeout de 14s e nenhuma GPU. Papel restante: registrador do
  domínio e site antigo.
- Ou seja: nenhum dos dois dispensa um provedor GPU se a meta é ACE-Step
  próprio e gratuito/barato. A Vercel dispensa apenas aceitando ElevenLabs.

## APIs prontas (comparativo, não recomendação)

- **Google Lyria 3.5**: US$ 0,08/música cheia (clip 30s US$ 0,04), sem free
  tier. Código já existe no Sonora; falta chave paga. Premium/comparativo.
- **Mureka**: a partir de US$ 0,03/música, mas pacotes pré-pagos a partir de
  US$ 1.000 — barreira alta para baixo volume.
- **Suno/Udio**: sem API pública self-serve nesta data.

## O que já foi implementado (sem conta nova, sem gasto)

- `api/_lib/music/provider.js` — seleção de provedor por env, entrada
  normalizada, cache por hash(prompt+letra+seed+duração+…), token de job
  assinado (sem banco), retry com backoff só em submit transitório.
- Provedores: `hf-space` (fallback atual, comportamento preservado),
  `modal` (recomendado) e `runpod` (contingência), ambos inativos até as
  variáveis existirem; provedor próprio fora do ar no submit volta para o
  fallback automaticamente.
- `api/music/jobs.js` — fila com estados `queued/generating/done/error`,
  progresso quando o provedor informa, polling do cliente com backoff.
  Limitação assumida: sem banco, o estado vive no provedor e o resultado
  expira com a janela dele; cache durável é o do navegador (IndexedDB).
- `api/music/generate-ace.js` — virou adaptador fino sobre a camada,
  mantendo o contrato síncrono antigo.
- Cliente (`RealAudioStudio`): usa a fila, mostra estado real, cache local
  por hash quando a seed é explícita, e corrige o player da 1ª tomada.
- `worker/modal/ace_step_app.py` — worker próprio pronto para o 1º deploy
  (protótipo: validar pacote/checkpoints/assinaturas na ativação).

## Ativação (precisa de aprovação do dono)

1. Criar conta na Modal (Starter, US$ 0) e cadastrar cartão — **só o dono
   faz isso**; confirmar aceitação do cartão brasileiro.
2. Configurar teto de orçamento do workspace em **US$ 30/mês** (nunca passar
   do crédito gratuito sem decisão explícita).
3. Criar o secret `sonora-modal-token` na Modal e deployar o worker
   (`modal deploy worker/modal/ace_step_app.py`); baixar os pesos para o
   Volume uma única vez.
4. Na Vercel, configurar: `SONORA_PROVIDER=modal`,
   `SONORA_MODAL_ENDPOINT_URL=<url do worker>`, `SONORA_MODAL_TOKEN=<mesmo
   token>`, `SONORA_JOB_SECRET=<segredo aleatório>`.
5. Gerar 10–20 músicas reais medindo: cold start, segundos de GPU por
   música, taxa de sucesso e qualidade em português (teste cego do roadmap).
6. Se o cartão for recusado ou o crédito mudar: ativar a contingência
   RunPod (`SONORA_PROVIDER=runpod` + `RUNPOD_API_KEY`/`RUNPOD_ENDPOINT_ID`)
   com o mesmo desenho em Docker.

## Critério de pronto desta etapa

- Tempo até a primeira música: ≤ 90s com cold start, ≤ 45s quente (90s de
  áudio, turbo), medido em 20 gerações.
- Taxa de sucesso ≥ 95% sem intervenção manual; falhas caem para o fallback
  ou mostram erro honesto com "tentar novamente".
- Custo por música mantida: US$ 0 dentro do crédito; bruto ≤ US$ 0,02.
- Nenhuma cobrança acima de US$ 30/mês sem decisão explícita do dono.

## Fontes consultadas (12/12/2026)

- Modal: pricing e billing oficiais (Starter US$ 0 + US$ 30/mês de crédito,
  cartão obrigatório, tarifas por segundo) — modal.com/pricing,
  modal.com/docs/guide/billing; levantamentos datados de nov–dez/2026
  conferindo a página oficial.
- Hugging Face ZeroGPU: docs oficiais (cotas 2/5/40 min/dia, até 2 Spaces
  gratuitos) — huggingface.co/docs/hub/spaces-zerogpu.
- Kaggle/Colab: documentação e levantamentos de nov–dez/2026 (~30 GPU-h/semana
  no Kaggle; limites do Colab gratuito não publicados).
- Lightning AI: página oficial de pricing (Studio CPU gratuito, GPU por
  segundo; créditos iniciais divergentes entre páginas).
- RunPod: docs oficiais de pricing serverless (flex, cold start e idle
  faturados) — docs.runpod.io/serverless/pricing.
- ACE-Step 1.5: repositório oficial (variantes turbo/XL, <10s/música em
  RTX 3090, MIT, API própria) — github.com/ace-step/ACE-Step-1.5.
- Vercel: limites oficiais de funções e AI Gateway (ElevenLabs Music
  US$ 0,15/min) — vercel.com/pricing, vercel.com/ai-gateway.
- Wix Velo: docs oficiais de limites de computação (containers 400–600MB,
  timeout 14s) — dev.wix.com.
- Lyria/Mureka/Suno/Udio: páginas e levantamentos de dez/2026 citados no
  roadmap; preços sujeitos a mudança.
