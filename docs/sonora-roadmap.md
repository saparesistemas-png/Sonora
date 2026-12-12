# Sonora — benchmark, arquitetura e critério de qualidade

Documento de decisão (12/12/2026). Valores de concorrentes são de fontes públicas
recentes e mudam; custos de infra são estimativas para aprovação, não cotações.

## Benchmark honesto

| Dimensão | Suno (v6, 2026) | MusicFlowAI ("Muvflow") | Sonora hoje |
|---|---|---|---|
| Modelo/vocal | Referência da categoria; vocal convincente, edição por seção, stems, Studio/DAW nos planos altos | Agrega modelos de terceiros; foco em vídeo + publicação no YouTube/autopilot | ACE-Step 1.5 turbo aberto via fila gratuita de terceiro; vocal é o elo fraco |
| Duração | Até 8 min por geração | Depende do modelo agregado | 30–120s configurável (padrão 90s) |
| Controle | Letra, estilo, extend/cover/replace, personas/vozes, custom models | Personas, pipeline de conteúdo | Prompt, letra com tags de estrutura, presets BR, seed reutilizável, 1–2 tomadas |
| Biblioteca | Nuvem, compartilhamento | Nuvem + publicação | Cofre local no navegador + histórico local |
| Preço | Pro ~US$ 10/mês (20 downloads/mês), Premier ~US$ 30/mês | A partir de ~US$ 19/mês | Grátis na fila pública; custo real aparece com infra própria |
| Direitos | Comercial nos planos pagos, atrelado a downloads | Licença conforme plano | ACE-Step é MIT (uso comercial permitido); declarar IA e garantir originalidade continua obrigatório |

Fontes públicas consultadas em 12/12/2026: páginas de preços/reviews do Suno v6,
MusicFlowAI e comparativos ACE-Step 1.5 × Suno v5/v6. ACE-Step empata em
estrutura/coerência em benchmarks dos autores, mas perde em alinhamento de
letra/estilo e polimento vocal; é rápido (<10s/música numa RTX 3090, <4 GB
VRAM no modelo padrão) e MIT.

## Onde o Sonora pode vencer de verdade

Não é copiar o Suno inteiro. É vencer no uso da HENIZA Cult:
1. **Português e ritmos brasileiros de fábrica**: presets sertanejo, forró/
   piseiro, pagode, bossa/MPB, funk, gospel, trap BR e rock nacional com
   direção musical escrita por quem produz aqui — e, no futuro, LoRA treinada
   no catálogo próprio da Cult (ACE-Step aceita LoRA a partir de poucas faixas).
2. **Fluxo Cult ponta a ponta**: gerar → escolher tomada → cofre → capa →
   distribuição/social, sem sair do ecossistema HENIZA e sem teto de downloads.
3. **Custo marginal perto de zero** com GPU própria/serverless, contra
   ~US$ 0,50 por música mantida no Suno Pro.
4. **Direitos claros**: modelo MIT + declaração de IA, sem depender de termos
   de terceiros que mudam (o Suno passou a contar downloads em 2026).

## Arquitetura recomendada (para aprovar com números)

Opção A — GPU serverless sob demanda (recomendada para começar):
- ACE-Step 1.5 (turbo e, para comparação, base/XL) em provedor serverless de
  GPU (ex.: RunPod/Modal/Replicate), fila própria com estados, progresso real,
  retry e cache por hash(prompt+letra+seed+duração).
- Estimativa: geração de 10–60s de GPU por música; a US$ 0,50–2,00/hora de GPU,
  custo de US$ 0,01–0,05 por música. Sem custo fixo relevante em baixo volume;
  cold start de dezenas de segundos é o preço.
- Áudio final em armazenamento de objetos (R2/S3) com URL assinada e streaming;
  biblioteca e contas no servidor (Postgres), limite de uso persistente.

Opção B — GPU dedicada alugada 24/7:
- RTX 4090/L4/A10 alugada: estimativa US$ 220–600/mês ligada o tempo todo.
- Latência mínima e previsível, mas só compensa com volume alto e constante
  (centenas de músicas/dia). Hoje, para a Cult, é dinheiro parado.

Opção C — API paga premium (Lyria e equivalentes):
- Código do Lyria já existe; falta chave paga e medir custo por música e
  qualidade em português. Usar como motor premium/comparativo, não como base,
  para não trocar uma dependência por outra.

Recomendação: A agora, C como comparativo, B só quando o volume provar.
Em qualquer opção: fila com progresso honesto, múltiplas tomadas, normalização
na saída, stems via separação quando houver GPU, e LoRA da Cult como
diferencial de médio prazo.

## Critério de qualidade: "melhor que o Suno" no uso da Cult

Teste cego, mesmo prompt e mesma letra, 10 briefs reais da Cult
(sertanejo, forró, pagode, gospel, MPB):
1. Gerar 2 tomadas no Sonora e 2 no Suno por brief, embaralhar e ouvir sem saber a origem.
2. Pontuar 1–5: vocal (afinação, português inteligível), arranjo/ritmo brasileiro,
   estrutura (verso/refrão), mix/master, vontade de publicar.
3. Medir: tempo até a primeira música aproveitável, taxa de aproveitamento
   das tomadas e custo por música mantida.
4. Meta para aposentar o Suno: Sonora vence ou empata em ≥60% dos briefs,
   tempo até música boa ≤ Suno e custo por música mantida menor.
