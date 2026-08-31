import { RhythmPreset, TrackInstrumentOption, SongInstrumentsSelection } from "../types";

export const DRUM_INSTRUMENTS: TrackInstrumentOption[] = [
  {
    id: "drums_acoustic_studio",
    name: "Bateria Acústica Estúdio Pro",
    category: "Acústico",
    description: "Kit completo com bumbo profundo, caixa estalada e pratos naturais.",
    timbreType: "acoustic"
  },
  {
    id: "drums_jazz_brushes",
    name: "Vassourinhas Jazz & Bossa",
    category: "Acústico",
    description: "Escovas suaves com rimshots leves, perfeito para Bossa Nova e Jazz.",
    timbreType: "brush"
  },
  {
    id: "drums_trap_808",
    name: "Kit 808 Trap & Drill",
    category: "Urbano / Eletrônico",
    description: "Sub kick encorpado, claps secos e hi-hats em rolls rápidos.",
    timbreType: "808"
  },
  {
    id: "drums_funk_carioca",
    name: "Tamborzão Funk Carioca",
    category: "Brasileiro",
    description: "Bumbo estalado, voltmix pulsante e beatbox clássico de baile.",
    timbreType: "tamborzao"
  },
  {
    id: "drums_forro_zabumba",
    name: "Percussão Forró (Zabumba & Triângulo)",
    category: "Brasileiro",
    description: "Zabumba grave marcada com o repique metálico do triângulo e agogô.",
    timbreType: "forro"
  },
  {
    id: "drums_pagode_pandeiro",
    name: "Percussão Pagode (Pandeiro & Surdo)",
    category: "Brasileiro",
    description: "Pandeiro com estalo na palma, surdo sincopado e tantã de marcação.",
    timbreType: "pagode"
  },
  {
    id: "drums_linndrum_80s",
    name: "Linndrum & Eletro Synth 80s",
    category: "Vintage / Retro",
    description: "Bateria eletrônica clássica anos 80 com gated reverb expansivo.",
    timbreType: "linn80s"
  },
  {
    id: "drums_latin_bongo",
    name: "Percussão Latina (Bongo & Güira)",
    category: "Latino",
    description: "Bongos cubanos, congas e a fricção rápida da güira de bachata e reggaeton.",
    timbreType: "latin"
  },
  {
    id: "drums_rock_heavy",
    name: "Bateria Rock & Pop Punk",
    category: "Rock",
    description: "Caixa potente com ataque firme, bumbos com pegada e pratos abertos.",
    timbreType: "rock"
  },
  {
    id: "drums_afrobeat_timbal",
    name: "Timbal Baiano & Afrobeat",
    category: "Brasileiro / Afro",
    description: "Timbales acelerados, shakers contínuos e surdos dançantes.",
    timbreType: "afro"
  }
];

export const BASS_INSTRUMENTS: TrackInstrumentOption[] = [
  {
    id: "bass_upright_acoustic",
    name: "Baixo Acústico Acetinado (Upright)",
    category: "Acústico",
    description: "Madeira acústica ressonante com pizzicato aveludado e calor natural.",
    timbreType: "upright"
  },
  {
    id: "bass_tuba_sousaphone",
    name: "Tuba Sinfônica & Sousafone Grave",
    category: "Sopros / Metais",
    description: "Grave acústico profundo de metal, perfeito para Fanfarras, Brass Bands, Polka, Baião e Orquestra.",
    timbreType: "tuba_bass"
  },
  {
    id: "bass_trombone_baixo",
    name: "Trombone Baixo & Brass Low",
    category: "Sopros / Metais",
    description: "Timbre encorpado de trombone grave com ataque articulado e corpo harmônico rico.",
    timbreType: "trombone_bass"
  },
  {
    id: "bass_precision_electric",
    name: "Baixo Elétrico Fender Precision",
    category: "Elétrico",
    description: "Médios encorpados e ataque clássico de dedos para Pop, Rock e MPB.",
    timbreType: "electric_fingers"
  },
  {
    id: "bass_808_saturated_sub",
    name: "Subgrave 808 Saturado & Slide",
    category: "Urbano / Eletrônico",
    description: "Onda senoidal pura de subgrave com saturação harmônica e glide suave.",
    timbreType: "808_sub"
  },
  {
    id: "bass_moog_analog_synth",
    name: "Synth Bass Moog Analógico",
    category: "Sintetizador",
    description: "Filtro ladder analógico quente, grave gordo para Synthwave, R&B e Funk.",
    timbreType: "moog"
  },
  {
    id: "bass_slap_funk",
    name: "Baixo Slap Funk 70s",
    category: "Elétrico",
    description: "Batidas com o polegar e puxadas estaladas cheias de groove.",
    timbreType: "slap"
  },
  {
    id: "bass_forro_piseiro",
    name: "Baixo Piseiro & Forró Pulsante",
    category: "Brasileiro",
    description: "Ataque rápido rearticulado com subgrave presente para dançar.",
    timbreType: "piseiro_bass"
  },
  {
    id: "bass_reese_dark",
    name: "Reese Bass Estéreo Profundo",
    category: "Sintetizador",
    description: "Ondas dente de serra desafinadas em estéreo com cauda densa.",
    timbreType: "reese"
  },
  {
    id: "bass_pick_rock",
    name: "Baixo Rock Palhetado com Drive",
    category: "Rock",
    description: "Ataque brilhante de palheta com leve overdrive valvulado.",
    timbreType: "pick_drive"
  }
];

export const HARMONY_INSTRUMENTS: TrackInstrumentOption[] = [
  {
    id: "harm_nylon_acoustic_guitar",
    name: "Violão de Nylon Brasileiro",
    category: "Acústico",
    description: "Dedilhado suave e acordes ricos com 7ª e 9ª para Bossa e MPB.",
    timbreType: "nylon_guitar"
  },
  {
    id: "harm_brass_section_metais",
    name: "Nipe de Metais (Trompete, Trombone, Trompa & Tuba)",
    category: "Sopros / Metais",
    description: "Harmonia potente com trompetes brilhantes, trompa francesa orquestral, trombones e base de tuba.",
    timbreType: "brass_section"
  },
  {
    id: "harm_trompas_french_horns",
    name: "Trompas Francesas Orquestrais (French Horns)",
    category: "Sopros / Metais",
    description: "Corpo harmônico nobre, redondo e aveludado em uníssono e acordes abertos.",
    timbreType: "trompa_harmony"
  },
  {
    id: "harm_grand_piano_steinway",
    name: "Piano de Cauda Steinway Acústico",
    category: "Acústico",
    description: "Riqueza harmônica cristalina e dinâmica polifônica completa.",
    timbreType: "grand_piano"
  },
  {
    id: "harm_fender_rhodes_mk2",
    name: "Piano Elétrico Fender Rhodes MKII",
    category: "Vintage",
    description: "Campainhas aveludadas com tremolo estéreo e calor de válvula.",
    timbreType: "rhodes"
  },
  {
    id: "harm_nordeste_accordion",
    name: "Sanfona / Acordeon Nordestino",
    category: "Brasileiro",
    description: "Palhetas duplas brilhantes de 120 baixos para Forró, Sertanejo e Piseiro.",
    timbreType: "accordion"
  },
  {
    id: "harm_viola_caipira_10c",
    name: "Viola Caipira de 10 Cordas",
    category: "Brasileiro",
    description: "Afinação Cebolão em Ré com ressonância metálica inconfundível.",
    timbreType: "viola_caipira"
  },
  {
    id: "harm_electric_strat_clean",
    name: "Guitarra Stratocaster Clean & Chorus",
    category: "Elétrico",
    description: "Acordes abertos brilhantes com modulação de chorus espacial.",
    timbreType: "clean_guitar"
  },
  {
    id: "harm_analog_poly_pad",
    name: "Sintetizador Poly Pad Analógico",
    category: "Sintetizador",
    description: "Colchão sonoro aveludado e envolvente para dar sustentação harmônica.",
    timbreType: "poly_pad"
  },
  {
    id: "harm_hammond_b3_organ",
    name: "Órgão Hammond B3 com Leslie",
    category: "Vintage",
    description: "Corpo harmônico encorpado com rotação Leslie viva para Gospel, Soul e Rock.",
    timbreType: "hammond"
  },
  {
    id: "harm_cavaquinho_rhythm",
    name: "Cavaquinho Harmônico de Roda",
    category: "Brasileiro",
    description: "Batidas rápidas de palheta cortando a mix no Samba e Pagode.",
    timbreType: "cavaquinho"
  },
  {
    id: "harm_rock_overdrive_guitars",
    name: "Guitarras Base com Overdrive",
    category: "Rock",
    description: "Paredes de som com power chords encorpados em amplificador valvulado.",
    timbreType: "rock_rhythm"
  }
];

export const LEAD_INSTRUMENTS: TrackInstrumentOption[] = [
  {
    id: "lead_trompete_solo",
    name: "Trompete Solo & Fanfarra Brilhante",
    category: "Sopros / Metais",
    description: "Trompete aberto com ataque metálico estalado, brilho nos agudos e vibrato expressivo.",
    timbreType: "trompete"
  },
  {
    id: "lead_trombone_vara",
    name: "Trombone de Vara Tenor (Slide & Warmth)",
    category: "Sopros / Metais",
    description: "Sopros encorpados de trombone tenor com slide contínuo, calor nos médios-graves e fraseado suave.",
    timbreType: "trombone"
  },
  {
    id: "lead_tuba_solo",
    name: "Tuba Sinfônica & Sousafone Solo",
    category: "Sopros / Metais",
    description: "Presença acústica majestosa nos graves e médios, ataque percussivo de ar e corpo metálico profundo.",
    timbreType: "tuba"
  },
  {
    id: "lead_trompa_french_horn",
    name: "Trompa Francesa Orquestral (French Horn)",
    category: "Sopros / Metais",
    description: "Timbre nobre, aveludado e circular com ressonância épica para temas melódicos marcantes.",
    timbreType: "trompa"
  },
  {
    id: "lead_alto_sax_flute",
    name: "Saxofone Alto & Flauta Doce",
    category: "Sopros",
    description: "Sopros expressivos com dinâmica de ar natural e vibrato emotivo.",
    timbreType: "sax_flute"
  },
  {
    id: "lead_trumpet_harmon",
    name: "Trompete com Surdina Harmon",
    category: "Sopros / Metais",
    description: "Timbre metálico intimista clássico de Jazz Noir, Bossa Nova e MPB.",
    timbreType: "trumpet_harmon"
  },
  {
    id: "lead_guitar_solo_drive",
    name: "Guitarra Solo com Drive & Delay",
    category: "Elétrico",
    description: "Sustain longo, harmônicos cantantes e bends expressivos.",
    timbreType: "solo_guitar"
  },
  {
    id: "lead_cavaquinho_solo",
    name: "Cavaquinho Solista Virtuoso",
    category: "Brasileiro",
    description: "Ponteios velozes e frases agudas para Samba, Choro e Pagode.",
    timbreType: "cavaquinho_lead"
  },
  {
    id: "lead_minimoog_saw",
    name: "Sintetizador Lead Minimoog Saw",
    category: "Sintetizador",
    description: "Onda dente de serra cortante com glide para Synthwave, Trap e Pop.",
    timbreType: "moog_lead"
  },
  {
    id: "lead_violin_staccato",
    name: "Violino & Cordas Staccato",
    category: "Orquestral",
    description: "Ataques rítmicos articulados de arco com elegância cinematográfica.",
    timbreType: "violin"
  },
  {
    id: "lead_edm_pluck_synth",
    name: "Sintetizador Pluck Moderno",
    category: "Sintetizador",
    description: "Decaimento rápido percussivo perfeito para melodias chiclete.",
    timbreType: "pluck"
  },
  {
    id: "lead_accordion_licks",
    name: "Sanfona Solista Nordestina",
    category: "Brasileiro",
    description: "Licks velozes de fole com trilos e ornamentações típicas de Forró e Sertanejo.",
    timbreType: "accordion_lead"
  },
  {
    id: "lead_harmonica_blues",
    name: "Gaita de Boca Blues & Folk",
    category: "Acústico",
    description: "Dobra de notas e expressividade rústica para Folk, Blues e Sertanejo Raiz.",
    timbreType: "harmonica"
  }
];

export const FX_INSTRUMENTS: TrackInstrumentOption[] = [
  {
    id: "fx_vinyl_rain_lofi",
    name: "Chiado de Vinil & Chuva Lo-Fi",
    category: "Orgânico",
    description: "Estalidos sutis de disco de vinil 33 RPM e som suave de chuva no vidro.",
    timbreType: "vinyl_rain"
  },
  {
    id: "fx_riser_subdrop_impact",
    name: "Riser Eletrônico & Sub Drop",
    category: "Eletrônico",
    description: "Subida de ruído branco com filtro dinâmico seguida de impacto grave.",
    timbreType: "riser_drop"
  },
  {
    id: "fx_shimmer_space_echo",
    name: "Reverb Shimmer & Tape Echo",
    category: "Espacial",
    description: "Cauda etérea com oitavas agudas e repetições hipnóticas de eco.",
    timbreType: "shimmer"
  },
  {
    id: "fx_nature_birds_wind",
    name: "Atmosfera Campestre (Pássaros & Vento)",
    category: "Orgânico",
    description: "Sons bucólicos de natureza para canções acústicas e MPB.",
    timbreType: "nature"
  },
  {
    id: "fx_stadium_crowd_cheers",
    name: "Plateia ao Vivo & Aplausos",
    category: "Ambiente",
    description: "Sensação de gravação ao vivo em show com aplausos e energia de público.",
    timbreType: "crowd"
  },
  {
    id: "fx_tape_saturation_wow",
    name: "Saturação de Fita & Wow/Flutter",
    category: "Vintage",
    description: "Textura analógica de fita magnética com leve variação de pitch vintage.",
    timbreType: "tape"
  }
];

// Catalog of 18 Comprehensive Rhythm Styles
export const EXPANDED_RHYTHM_PRESETS: RhythmPreset[] = [
  // 1. Brasileiros & Regionais
  {
    id: "forro_piseiro",
    name: "Forró Pé-de-Serra & Piseiro",
    category: "brasileiro",
    categoryLabel: "Ritmos Brasileiros",
    defaultBpm: 138,
    timeSignature: "2/4",
    defaultKey: "Am",
    description: "Zabumba marcada, triângulo sincopado e sanfona de 120 baixos com refrão contagiante.",
    tags: ["Forró", "Piseiro", "Sanfona", "Nordeste", "Dançante"],
    defaultInstruments: {
      drums: "drums_forro_zabumba",
      bass: "bass_forro_piseiro",
      harmony: "harm_nordeste_accordion",
      lead: "lead_accordion_licks",
      fx: "fx_tape_saturation_wow"
    },
    promptTemplate: "Forró animado estilo piseiro com sanfona marcante, zabumba no tempo forte, triângulo repicado e letra apaixonada sobre dançar agarradinho até o sol raiar, 138 BPM, tom Am"
  },
  {
    id: "samba_pagode",
    name: "Samba & Pagode Moderno",
    category: "brasileiro",
    categoryLabel: "Ritmos Brasileiros",
    defaultBpm: 104,
    timeSignature: "2/4",
    defaultKey: "Dm7",
    description: "Pandeiro com estalo, surdo no contra-tempo, cavaquinho harmônico e solo de cavaco.",
    tags: ["Samba", "Pagode", "Cavaquinho", "Pandeiro", "Roda de Samba"],
    defaultInstruments: {
      drums: "drums_pagode_pandeiro",
      bass: "bass_precision_electric",
      harmony: "harm_cavaquinho_rhythm",
      lead: "lead_cavaquinho_solo",
      fx: "fx_stadium_crowd_cheers"
    },
    promptTemplate: "Pagode romântico moderno com cavaquinho brilhante, percussão de pandeiro e tantã, letra poética sobre reencontro amoroso numa tarde de domingo, 104 BPM, tom Dm7"
  },
  {
    id: "bossa_nova_mpb",
    name: "Bossa Nova & MPB Acústica",
    category: "brasileiro",
    categoryLabel: "Ritmos Brasileiros",
    defaultBpm: 84,
    timeSignature: "4/4",
    defaultKey: "Dm7",
    description: "Violão de nylon sofisticado com acordes dissonantes, vassourinha jazz e flauta suave.",
    tags: ["Bossa Nova", "MPB", "Violão de Nylon", "Jazz", "Poético"],
    defaultInstruments: {
      drums: "drums_jazz_brushes",
      bass: "bass_upright_acoustic",
      harmony: "harm_nylon_acoustic_guitar",
      lead: "lead_alto_sax_flute",
      fx: "fx_vinyl_rain_lofi"
    },
    promptTemplate: "Bossa Nova acústica com violão de nylon com acordes com 7ª e 9ª, letra poética sobre noite chuvosa e luzes da cidade, 84 BPM, tom Dm7"
  },
  {
    id: "sertanejo_universitario",
    name: "Sertanejo Universitário & Modão",
    category: "brasileiro",
    categoryLabel: "Ritmos Brasileiros",
    defaultBpm: 128,
    timeSignature: "4/4",
    defaultKey: "G",
    description: "Viola caipira de 10 cordas, sanfona marcante, violão aço e refrão com duas vozes.",
    tags: ["Sertanejo", "Modão", "Viola Caipira", "Sanfona", "Romântico"],
    defaultInstruments: {
      drums: "drums_acoustic_studio",
      bass: "bass_precision_electric",
      harmony: "harm_viola_caipira_10c",
      lead: "lead_accordion_licks",
      fx: "fx_nature_birds_wind"
    },
    promptTemplate: "Sertanejo moderno com introdução de viola caipira, sanfona envolvente e letra romântica com refrão marcante sobre saudade e reencontro, 128 BPM, tom G"
  },
  {
    id: "funk_carioca_mandela",
    name: "Funk Carioca / Mandelão 130-150 BPM",
    category: "brasileiro",
    categoryLabel: "Ritmos Brasileiros",
    defaultBpm: 132,
    timeSignature: "4/4",
    defaultKey: "Am",
    description: "Tamborzão acelerado, beatbox seco, subgrave pulsante e vocal com autotune agressivo.",
    tags: ["Funk", "Mandelão", "Tamborzão", "Baile", "Subgrave"],
    defaultInstruments: {
      drums: "drums_funk_carioca",
      bass: "bass_808_saturated_sub",
      harmony: "harm_electric_strat_clean",
      lead: "lead_minimoog_saw",
      fx: "fx_riser_subdrop_impact"
    },
    promptTemplate: "Funk carioca moderno dançante com tamborzão clássico, subgrave estalado de baile, sintetizador marcante e vocal envolvente sobre curtir a noite na praia, 132 BPM, tom Am"
  },
  {
    id: "axe_afrobeat_baiano",
    name: "Axé Music & Afrobeat Baiano",
    category: "brasileiro",
    categoryLabel: "Ritmos Brasileiros",
    defaultBpm: 136,
    timeSignature: "4/4",
    defaultKey: "C",
    description: "Timbalada rápida, surdos dançantes, guitarras baianas e metais vibrantes.",
    tags: ["Axé", "Bahia", "Timbal", "Carnaval", "Afrobeat"],
    defaultInstruments: {
      drums: "drums_afrobeat_timbal",
      bass: "bass_precision_electric",
      harmony: "harm_electric_strat_clean",
      lead: "lead_alto_sax_flute",
      fx: "fx_stadium_crowd_cheers"
    },
    promptTemplate: "Axé music eletrizante de Salvador com percussão pesada de timbal, guitarra baiana sincopada e refrão de multidão de carnaval, 136 BPM, tom C"
  },

  // 2. Latinos & Urbanos
  {
    id: "reggaeton_dembow",
    name: "Reggaeton Urbano & Dembow",
    category: "latino",
    categoryLabel: "Ritmos Latinos & Tropicais",
    defaultBpm: 94,
    timeSignature: "4/4",
    defaultKey: "F#m",
    description: "Batida clássica de Dembow latino, percussão sincopada, subgrave 808 e sintetizador pluck.",
    tags: ["Reggaeton", "Dembow", "Latino", "Urbano", "Club"],
    defaultInstruments: {
      drums: "drums_latin_bongo",
      bass: "bass_808_saturated_sub",
      harmony: "harm_analog_poly_pad",
      lead: "lead_edm_pluck_synth",
      fx: "fx_riser_subdrop_impact"
    },
    promptTemplate: "Reggaeton urbano latino com batida dembow envolvente, sintetizador moderno, vocal melódico sobre dançar na noite quente de verão, 94 BPM, tom F#m"
  },
  {
    id: "bachata_moderna",
    name: "Bachata Sensual Dominicana",
    category: "latino",
    categoryLabel: "Ritmos Latinos & Tropicais",
    defaultBpm: 126,
    timeSignature: "4/4",
    defaultKey: "Em",
    description: "Bongos articulados, güira metálica rápida, violão dedilhado com chorus e baixo melódico.",
    tags: ["Bachata", "Sensual", "Dedilhado", "Latino", "Romântico"],
    defaultInstruments: {
      drums: "drums_latin_bongo",
      bass: "bass_precision_electric",
      harmony: "harm_nylon_acoustic_guitar",
      lead: "lead_guitar_solo_drive",
      fx: "fx_shimmer_space_echo"
    },
    promptTemplate: "Bachata contemporânea estilo Romeo Santos com violão dedilhado com chorus cristalino, bongo ágil, güira e letra sensual de amor, 126 BPM, tom Em"
  },

  // 3. Urbanos & Eletrônicos
  {
    id: "trap_drill_808",
    name: "Trap Beat Melódico & Drill",
    category: "urbano",
    categoryLabel: "Ritmos Urbanos & Modernos",
    defaultBpm: 138,
    timeSignature: "4/4",
    defaultKey: "Cm",
    description: "Subgrave 808 com slides longos, hi-hats em sextina ultrarrápidos e piano sombrio.",
    tags: ["Trap", "808", "Drill", "Autotune", "Grave"],
    defaultInstruments: {
      drums: "drums_trap_808",
      bass: "bass_808_saturated_sub",
      harmony: "harm_grand_piano_steinway",
      lead: "lead_minimoog_saw",
      fx: "fx_riser_subdrop_impact"
    },
    promptTemplate: "Trap melódico com 808 subgrave pesado com slides, hi-hats acelerados, piano atmosférico menor e vocal autotunado expressivo, 138 BPM, tom Cm"
  },
  {
    id: "lofi_chillhop",
    name: "Lo-Fi Chillhop & Study Beats",
    category: "urbano",
    categoryLabel: "Ritmos Urbanos & Modernos",
    defaultBpm: 76,
    timeSignature: "4/4",
    defaultKey: "Ebmaj7",
    description: "Piano elétrico Fender Rhodes com tremolo, chiado nostálgico de vinil e batida boom-bap relaxante.",
    tags: ["Lo-Fi", "Chillhop", "Rhodes", "Vinil", "Relaxante"],
    defaultInstruments: {
      drums: "drums_jazz_brushes",
      bass: "bass_upright_acoustic",
      harmony: "harm_fender_rhodes_mk2",
      lead: "lead_alto_sax_flute",
      fx: "fx_vinyl_rain_lofi"
    },
    promptTemplate: "Lo-Fi chillhop relaxante com piano Rhodes vintage, ruído aconchegante de vinil e chuva, linha de baixo aveludada e melodia reconfortante, 76 BPM, tom Ebmaj7"
  },
  {
    id: "rnb_neo_soul",
    name: "R&B Contemporâneo & Neo-Soul",
    category: "urbano",
    categoryLabel: "Ritmos Urbanos & Modernos",
    defaultBpm: 88,
    timeSignature: "4/4",
    defaultKey: "Abmaj7",
    description: "Groove lento e aveludado, piano Rhodes, estalos de dedos e harmonias vocais profundas.",
    tags: ["R&B", "Neo-Soul", "Aveludado", "Groove", "Romântico"],
    defaultInstruments: {
      drums: "drums_acoustic_studio",
      bass: "bass_moog_analog_synth",
      harmony: "harm_fender_rhodes_mk2",
      lead: "lead_trumpet_harmon",
      fx: "fx_shimmer_space_echo"
    },
    promptTemplate: "R&B contemporâneo aveludado com piano Rhodes com modulação, estalo de dedos, linha de baixo profunda e vocal soul emotivo, 88 BPM, tom Abmaj7"
  },
  {
    id: "synthwave_80s",
    name: "Synthwave / Retrowave 80s",
    category: "eletronico",
    categoryLabel: "Ritmos Eletrônicos & Sintetizadores",
    defaultBpm: 118,
    timeSignature: "4/4",
    defaultKey: "Am",
    description: "Bateria Linndrum com gated reverb, arpejos analógicos e sintetizadores luminosos neon.",
    tags: ["Synthwave", "80s", "Retrowave", "Cyberpunk", "Neon"],
    defaultInstruments: {
      drums: "drums_linndrum_80s",
      bass: "bass_moog_analog_synth",
      harmony: "harm_analog_poly_pad",
      lead: "lead_minimoog_saw",
      fx: "fx_riser_subdrop_impact"
    },
    promptTemplate: "Synthwave retrô anos 80 nostálgico com bateria Linndrum com gated reverb, sintetizador analógico arpejado, clima neon e vocal épico, 118 BPM, tom Am"
  },
  {
    id: "house_brazilian_bass",
    name: "House & Brazilian Bass 125 BPM",
    category: "eletronico",
    categoryLabel: "Ritmos Eletrônicos & Sintetizadores",
    defaultBpm: 125,
    timeSignature: "4/4",
    defaultKey: "Fm",
    description: "Kick 4-on-the-floor potente, bassline sub grave marcante e sintetizadores envolventes de pista.",
    tags: ["House", "EDM", "Brazilian Bass", "Balada", "4-on-Floor"],
    defaultInstruments: {
      drums: "drums_acoustic_studio",
      bass: "bass_808_saturated_sub",
      harmony: "harm_analog_poly_pad",
      lead: "lead_edm_pluck_synth",
      fx: "fx_riser_subdrop_impact"
    },
    promptTemplate: "House e Brazilian Bass com bumbo 4-on-the-floor pesado, linha de baixo agressiva no estilo Alok/Vintage Culture e claps abertos de pista, 125 BPM, tom Fm"
  },
  {
    id: "afrobeat_amapiano",
    name: "Afrobeat & Amapiano",
    category: "eletronico",
    categoryLabel: "Ritmos Eletrônicos & Sintetizadores",
    defaultBpm: 114,
    timeSignature: "4/4",
    defaultKey: "Gm",
    description: "Log drums percussivos, shakers contínuos, piano jazz suave e saxofone melódico.",
    tags: ["Amapiano", "Afrobeat", "Log Drum", "Groove", "Tropical"],
    defaultInstruments: {
      drums: "drums_afrobeat_timbal",
      bass: "bass_reese_dark",
      harmony: "harm_fender_rhodes_mk2",
      lead: "lead_alto_sax_flute",
      fx: "fx_shimmer_space_echo"
    },
    promptTemplate: "Amapiano moderno com batida envolvente de log drum, shakers orgânicos, piano jazz suave e saxofone elegante, 114 BPM, tom Gm"
  },

  // 4. Pop, Rock, Sacro & Reggae
  {
    id: "pop_rock_indie",
    name: "Pop Rock & Indie Alternativo",
    category: "pop_rock",
    categoryLabel: "Pop, Rock & Indie",
    defaultBpm: 124,
    timeSignature: "4/4",
    defaultKey: "C",
    description: "Guitarras elétricas limpas e com overdrive, bateria acústica sólida e refrão potente.",
    tags: ["Indie Rock", "Pop Rock", "Guitarras", "Bateria", "Enérgico"],
    defaultInstruments: {
      drums: "drums_rock_heavy",
      bass: "bass_pick_rock",
      harmony: "harm_rock_overdrive_guitars",
      lead: "lead_guitar_solo_drive",
      fx: "fx_stadium_crowd_cheers"
    },
    promptTemplate: "Indie Pop Rock contemporâneo com guitarras elétricas cintilantes, linha de baixo melódica, bateria acústica cheia e refrão com muita energia, 124 BPM, tom C"
  },
  {
    id: "pop_punk_2000s",
    name: "Pop Punk & Emo Rock 2000s",
    category: "pop_rock",
    categoryLabel: "Pop, Rock & Indie",
    defaultBpm: 160,
    timeSignature: "4/4",
    defaultKey: "E",
    description: "Ritmo acelerado, guitarras distorcidas com power chords, baixo palhetado e vocal enérgico.",
    tags: ["Pop Punk", "2000s", "Power Chords", "Acelerado", "Juventude"],
    defaultInstruments: {
      drums: "drums_rock_heavy",
      bass: "bass_pick_rock",
      harmony: "harm_rock_overdrive_guitars",
      lead: "lead_guitar_solo_drive",
      fx: "fx_riser_subdrop_impact"
    },
    promptTemplate: "Pop Punk enérgico anos 2000 no estilo Blink-182 e Fresno com power chords rápidos de guitarra distorcida, bateria rápida e letra jovem e expressiva, 160 BPM, tom E"
  },
  {
    id: "trap_gospel_worship",
    name: "Trap Gospel & Louvor Contemporâneo",
    category: "sacro",
    categoryLabel: "Sacro & Adoração",
    defaultBpm: 120,
    timeSignature: "4/4",
    defaultKey: "Gmaj7",
    description: "Piano de cauda acústico celestial, cordas orquestrais e 808 melódico inspirador.",
    tags: ["Gospel", "Worship", "Louvor", "Piano", "Esperança"],
    defaultInstruments: {
      drums: "drums_trap_808",
      bass: "bass_808_saturated_sub",
      harmony: "harm_grand_piano_steinway",
      lead: "lead_violin_staccato",
      fx: "fx_shimmer_space_echo"
    },
    promptTemplate: "Trap Gospel inspirador com introdução de piano de cauda acústico, pads celestiais, batida de trap moderna e letra de adoração, fé e gratidão com refrão grandioso, 120 BPM, tom Gmaj7"
  },
  {
    id: "reggae_roots_dub",
    name: "Reggae Roots & Dub Jamaicano",
    category: "brasileiro",
    categoryLabel: "Reggae & Dub",
    defaultBpm: 74,
    timeSignature: "4/4",
    defaultKey: "Am",
    description: "Skank de guitarra no contra-tempo, baixo subgrave pesado e efeitos de delay e eco espacial.",
    tags: ["Reggae", "Roots", "Dub", "Skank", "Paz"],
    defaultInstruments: {
      drums: "drums_acoustic_studio",
      bass: "bass_moog_analog_synth",
      harmony: "harm_electric_strat_clean",
      lead: "lead_alto_sax_flute",
      fx: "fx_shimmer_space_echo"
    },
    promptTemplate: "Reggae Roots com guitarra marcando o contra-tempo, linha de baixo profunda e melódica, efeitos de eco dub e mensagem de paz e positividade, 74 BPM, tom Am"
  }
];
