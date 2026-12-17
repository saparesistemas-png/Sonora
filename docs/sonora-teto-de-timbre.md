# Sonora — componentes do teto de timbre HENIZA

Decisão do Natanael (2026-12-16): procurar os componentes — ou produzir os
nossos — para romper o teto de timbre, incorporando o **engenheiro Harvard**
como função técnica interna de elite (engenharia de áudio/ML nível pesquisa).
Não é uma pessoa real nem um diploma: é o papel que mede, compara com
evidência, verifica licença antes de embarcar e não promete o que o ouvido
ainda não aprovou.

Regras permanentes: custo zero agora; nada pago sem decisão explícita do
Natanael; licença do **código ≠ licença dos pesos**; voz só com consentimento
registrado; nada de copiar voz/artista.

## O que já produzimos e incorporamos (custo zero, no ar)

Componentes próprios em `api/_lib/music/timbre.js`, usados pela Produção
profissional (`api/_lib/music/production.js`):

1. **LUFS integrado BS.1770** — ponderação K (shelf + high-pass), blocos de
   400 ms com overlap, gates absoluto/relativo. Antes era estimativa por RMS.
2. **Limiter lookahead próprio** (5 ms, release ~90 ms, teto -1 dBTP) com
   iteração de ganho: sobe para -14 LUFS compensando o que o limiter segurou,
   sem passar de +9 dB nem esmagar (se a redução passa de 4 dB, aceita ficar
   abaixo do alvo). Antes o ganho parava no pico e a música saía baixa.
3. **True-peak estimado** por sobreamostragem 4x.
4. **Polimento de timbre leve**: high-pass 25 Hz (tira sub/lama inaudível) e
   largura estéreo discreta (+6% no side) só com correlação saudável.
5. **Análise de timbre rica**: bandas (sub/graves/médios/presença/ar),
   centroide, rolloff 85%, flatness espectral, crest factor, correlação e
   largura estéreo → nota de timbre 0–100 transparente, que entra na nota da
   tomada (voz 25 + timbre 25 + volume 20 + dinâmica 15 + silêncio 10 +
   duração 5).
6. **Entrega MP3 192 kbps leve** no site (~2,1 MB por 90 s, contra ~17 MB de
   WAV): encoder LAME via `@breezystack/lamejs` 1.2.7 (**LGPL-3.0**, usado sem
   modificação, como dependência declarada; fonte: npm/GitHub do projeto).
   Se o encoder falhar, entrega WAV masterizado e diz o formato real.

Validação local (2026-12-16, tomadas reais J/K): master medido por fora
(ffmpeg loudnorm) em **-14,25 LUFS integrados, true-peak -0,95 a -1,26 dBTP**;
tomada artificialmente baixada em 8 dB voltou a -14 LUFS com só 0,6 dB de
redução do limiter. Quem diz se soa profissional continua sendo o ouvido do
Natanael.

## Mapa de componentes (licença, custo, GPU, ganho, risco)

Pesquisa em fontes primárias (repos/model cards oficiais), 2026-12-16.
Preços de GPU são ordem de grandeza coletada; reconferir antes de gastar.

### Gerador
| Componente | Licença | GPU/custo | Ganho esperado | Risco |
|---|---|---|---|---|
| ACE-Step 1.5 **turbo** 2B (atual) | MIT código+pesos | <4–16 GB c/ offload; rápido | Baseline; permite best-of-N | Teto de timbre atual |
| ACE-Step **SFT** 50 passos | MIT | ~6× tempo do turbo | CFG/controle; qualidade bruta não é garantida maior (zoo oficial: turbo "Very High", SFT "High") | Pagar 6× GPU por ganho incerto — só com A/B cego |
| ACE-Step **base** 50 passos | MIT | idem SFT | **extract (stems), lego (camada), complete (acompanhamento p/ vocal)** — chave do teto | Qualidade bruta menor; worker precisa de turbo+base |
| ACE-Step **XL 4B** turbo | MIT | pesos ~9 GB; 16–24 GB prático | Provável maior salto de timbre no ACE | Exige GPU maior; medir custo/música |
| **HeartMuLa** 3B | Apache-2.0 código+pesos (exceto MuLaCover CC BY-NC) | ~10–16 GB, 48 kHz | 2º motor cantado comercialmente limpo | pt-BR não é língua de destaque — testar pronúncia |
| YuE v1 7B | Apache-2.0 c/ crédito | pesado/lento (≥80 GB p/ música cheia) | Vocal histórico | Inviável p/ grátis em escala |
| YuE2 / MusicGen / EnCodec pesos | **CC BY-NC** | — | — | **Fora do comercial** |
| DiffRhythm | Apache-2.0 + VAE Stability Community | ≥8 GB | Rápido, letra cronometrada | Licença mista c/ registro; pt-BR fraco provável |

### Stems, voz, instrumentos
| Componente | Licença | Uso | Risco |
|---|---|---|---|
| ACE-Step base **extract** | MIT | Stems coerentes c/ a geração; remixar voz/instrumental | Qualidade a medir |
| UVR MDX-Net (modelos UVR) | MIT c/ crédito | Vocal/instrumental externo limpo | Conferir modelo a modelo |
| Demucs pesos / RoFormer vários | ambígua/sem licença clara | — | **Não embarcar comercial sem licença escrita** |
| Seed-VC | GPL-3.0 | Voz consentida zero-shot 1–30 s, testar já | Isolar processo; repo arquivado |
| RVC / Applio | MIT | Voz própria treinada (10–30 min limpos) = qualidade final | Nunca modelo de voz de terceiro sem licença |
| OpenVoice V2 | MIT | Timbre de fala | Canto perde expressão |
| Fish Speech | Community: proíbe serviço hospedado | — | **Incompatível com Sonora** |
| Humanização MIDI própria + Groove MIDI Dataset | próprio / CC BY 4.0 | Swing, micro-timing, ghost notes | Nenhum relevante |
| VCSL, VSCO 2 CE, FreePats | CC0 | Instrumentos reais redistribuíveis | Nenhum |
| Salamander Grand Piano | CC BY 3.0 | Piano real | Crédito |
| sfizz / FluidSynth | BSD-2 / LGPL-2.1+ | Render SFZ/SoundFont no worker CPU | sfizz arquivado: pinar versão |

### DSP, avaliação, entrega
| Componente | Licença | Uso | Risco |
|---|---|---|---|
| **DSP próprio HENIZA** (este documento) | nosso | LUFS, limiter, timbre, MP3 | Manutenção nossa |
| FFmpeg loudnorm+alimiter no worker | LGPL/GPL conforme build | Master 2 passadas onde o WAV nasce | Processo separado |
| pyloudnorm | MIT | Medição em Python | Nenhum |
| Matchering / Pedalboard | GPL-3.0 | Master por referência/efeitos | Isolar; tende a esmagar |
| Audiobox Aesthetics (Meta) | CC BY 4.0 | **Seletor best-of-N** (produção/enjoyment) | Calibrar c/ ouvido do Natanael |
| CLAP LAION (checkpoint Apache-2.0) | depende do checkpoint | Aderência prompt↔áudio | Conferir checkpoint exato |
| DAC / BigVGAN | MIT | Codec/vocoder p/ pipeline próprio futuro | Não melhora saída pronta do ACE |
| lamejs (MP3) | LGPL-3.0 | Entrega leve (já incorporado) | Aviso/fonte declarados |

### Custo GPU (ordem de grandeza, coletado 2026-12-16)
- **Modal Starter**: US$0/mês + **US$30/mês de crédito**; T4 ~US$0,54/h,
  L4 (24 GB) ~US$0,74/h, A10 ~US$0,99/h, A100-80 ~US$2,69/h. GPU exige método
  de pagamento cadastrado → **spending limit travado no crédito é obrigatório**
  para continuar custo zero.
- RunPod: sem tier grátis (pré-pago). Só com receita/decisão.

## Plano de construção em fases

**Fase 0 — feita (R$ 0):** master próprio com limiter + LUFS BS.1770, análise
de timbre, MP3 leve. Ganho: volume de streaming sem clipar, entrega que abre
no celular, seleção de tomada com critério de timbre.

**Fase 1 — custo zero dentro do crédito Modal (decisão dele p/ spending
limit):** worker com ACE-Step **base** ao lado do turbo: extract → remix de
voz (de-esser/EQ/comp só na voz, sidechain), lego/complete; repaint do trecho
ruim em vez de regerar; best-of-3 turbo com Audiobox+CLAP e teto de segundos.
Custo estimado: só segundos de GPU dentro dos US$30/mês de crédito; medir
custo por música entregue incluindo cold start.

**Fase 2 — voz do artista (R$ 0 + amostra dele):** Seed-VC isolado para teste
com ~30 s dele cantando; depois RVC/Applio treinado com 10–30 min limpos.
Consentimento registrado. Ganho: identidade vocal própria, o que nenhum
gerador genérico entrega.

**Fase 3 — camada de instrumentos reais (R$ 0):** humanização MIDI própria +
SFZ CC0 (VCSL/Salamander/Karoryfer) dobrando/substituindo bateria, baixo e
piano via stems/lego. Ganho: "instrumento de verdade" sem sample library paga.

**Fase 4 — só com receita/decisão dele:** XL turbo em GPU 16–24 GB
(~US$0,74–0,99/h Modal, ~1–3 min/música ⇒ centavos por música quente, cold
start à parte), HeartMuLa como motor B em A/B cego pt-BR, LoRA de estilo
HENIZA com catálogo próprio autorizado (oficial: ~8 músicas ≈ 1 h em GPU
12 GB), fila prioritária e WAV/stems como produto pago. SFT só onde o CFG
resolver prompt que o turbo erra, provado em A/B.

**Não fazer:** MusicGen/EnCodec/YuE2/Fish em produção comercial; pesos
Demucs/RoFormer sem licença escrita; GPL embutido sem isolar; transcodificar
WAV pesado via função web; prometer "melhor que Suno" antes de A/B cego no
celular do Natanael.
