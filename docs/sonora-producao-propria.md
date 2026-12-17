# Sonora — ferramenta própria de produção musical (HENIZA)

Decisão do Natanael (2026-12-16): criar a nossa própria ferramenta para
gerar som profissional e humano, em vez de só chamar um motor pronto.

## O que é — e o que não é

- **Não é** treinar um modelo fundacional do zero: inviável a custo zero
  (dados, GPU e tempo de um Suno/Lyria estão fora do alcance atual).
- **É** a camada de produção da HENIZA sobre motor aberto (ACE-Step 1.5,
  MIT): direção musical, letra cantável, arranjo humanizado por gênero,
  geração em tomadas, análise objetiva, seleção assistida, masterização
  e entrega. É essa camada que transforma "gerador" em "produção".

## Pipeline (implementado)

1. **Ficha de produção** (`api/_lib/music/production.js`): gênero, BPM,
   tom sugerido, estrutura, instrumentação humanizada, dinâmica, direção
   de voz e métrica da letra, a partir do pedido simples.
2. **Geração**: ACE-Step com presets voz clara + arranjo humanizado
   (`api/_lib/music/provider.js`), 2 tomadas por padrão na tela.
3. **Análise objetiva** de cada tomada: duração, LUFS integrado BS.1770
   (ponderação K + gates), true-peak, dinâmica, silêncio, energia na faixa
   da voz e **perfil de timbre** (bandas, centroide, flatness, estéreo) —
   nota 0–100 transparente, com os critérios visíveis. A nota recomenda;
   o ouvido decide.
4. **Masterização própria HENIZA** (`api/_lib/music/timbre.js`): polimento
   leve + **limiter lookahead** com teto -1 dBTP e iteração de ganho para
   -14 LUFS sem esmagar, entrega **MP3 192 kbps leve** para o celular.
   Ver `docs/sonora-teto-de-timbre.md` (mapa de componentes e fases).
5. **Entrega**: player, tomadas comparáveis com nota e recomendação,
   download, cofre local e compartilhamento.

Ativação: `production: true` em `POST /api/music/jobs` (a tela envia por
padrão no modo Produção profissional). Sem a flag, o fluxo antigo não muda.

## Limites honestos

- O teto de timbre continua sendo o ACE-Step **turbo** (8 passos)
  gratuito: prompt e produção melhoram direção, seleção e acabamento,
  mas não viram banda de verdade nem eliminam artefato do modelo.
- LUFS é integrado BS.1770 medido no servidor (validado contra ffmpeg
  loudnorm: -14,25 LUFS); a faixa da voz e a nota de timbre são
  heurísticas espectrais transparentes, não ouvido humano.
- Cold start do worker pode passar de 1 minuto; qualidade varia por
  tomada (por isso 2 tomadas e análise).

## Caminho de evolução (quando houver receita)

1. Modelo ACE-Step **SFT** (50 passos) no worker Modal próprio + stems,
   repaint e cover para corrigir trechos em vez de regerar tudo.
2. Conversão de voz com consentimento (Seed-VC/RVC) para a voz do
   próprio artista sobre a tomada escolhida.
3. Fila com prioridade e WAV/stems como entrega paga (MP3 leve já é o padrão).
4. GPU própria/treino fino (LoRA) com repertório licenciado da HENIZA
   Cult — o passo que aproxima de um motor "nosso" de verdade.
