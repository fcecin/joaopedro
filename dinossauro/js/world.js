(function (DH) {
  'use strict';

  DH.TILE = 30;
  DH.VIEW_W = 960;
  DH.VIEW_H = 540;

  // Clean, minimalist, uncluttered color palettes per phase
  const ZONES = {
    fase1: {
      name: 'Fase 1 — Planície dos Zé Florildos',
      music: 'fase1',
      bgTop: '#162838',
      bgBot: '#294c5e',
      shapeColor: 'rgba(130, 215, 185, 0.08)',
      tileFill: '#324b44',
      tileTop: '#56c77a',
      tileEdge: '#1d2d29',
      platColor: '#d99b52',
      accent: '#6ee7b7'
    },
    fase2: {
      name: 'Fase 2 — Pomar das Mangas Lutadoras',
      music: 'fase2',
      bgTop: '#2e1a12',
      bgBot: '#57311e',
      shapeColor: 'rgba(255, 190, 92, 0.08)',
      tileFill: '#543528',
      tileTop: '#f59e0b',
      tileEdge: '#2e1b13',
      platColor: '#fbbf24',
      accent: '#fcd34d'
    },
    fase3: {
      name: 'Fase 3 — Ringue dos Ovos',
      music: 'fase3',
      bgTop: '#19162e',
      bgBot: '#312854',
      shapeColor: 'rgba(167, 139, 250, 0.09)',
      tileFill: '#3b335c',
      tileTop: '#a78bfa',
      tileEdge: '#1f1a33',
      platColor: '#e2c06b',
      accent: '#c4b5fd'
    },
    boss: {
      name: 'Arena do Golem de Pedra',
      music: 'boss1',
      bgTop: '#18141c',
      bgBot: '#33242b',
      shapeColor: 'rgba(248, 113, 113, 0.07)',
      tileFill: '#473e47',
      tileTop: '#9ca3af',
      tileEdge: '#241f26',
      platColor: '#d1d5db',
      accent: '#f87171'
    }
  };

  function buildRooms() {
    const rooms = {
      // ================================================================
      // FASE 1 — PLANÍCIE DOS ZÉ FLORILDOS (Zé Florildo + Desbloqueio do DASH)
      // ================================================================
      fase1_vale: {
        id: 'fase1_vale',
        phase: 1,
        title: 'Fase 1 · Vale do Dino',
        zone: 'fase1',
        gx: 0,
        gy: 1,
        // 34 cols x 18 rows
        map: [
          '##################################',
          '##################################',
          '##..............................##',
          '##..............................##',
          '##..............................##',
          '##..======......................##',
          '##..............................##',
          '##..............................##',
          '##..............................##',
          '##..........=====...............##',
          '##..............................##',
          '##..............................##',
          '##..............................##',
          '##......=====...........=====.....',
          '##................................',
          '##................................',
          '##################################',
          '##################################'
        ],
        checkpoints: [
          { id: 'cp_vale', col: 5, row: 15, label: 'Acampamento do Dino' }
        ],
        crates: [
          { id: 'c_1a_1', col: 11, row: 15 },
          { id: 'c_1a_2', col: 26, row: 12 }
        ],
        pickups: [
          {
            id: 'hp_vale_secret',
            type: 'maxHp',
            amount: 1,
            col: 5.5,
            row: 4,
            title: '+1 CORAÇÃO MÁXIMO!',
            subtitle: 'Segredo alto do Vale (Double Jump)!'
          }
        ],
        enemies: [
          { type: 'ze_florildo', col: 17, row: 15, minCol: 12, maxCol: 22 },
          { type: 'ze_florildo', col: 27, row: 15, minCol: 22, maxCol: 31 }
        ],
        signs: [
          { col: 7, row: 15, text: 'X/J: Katanada (SEGURE após atacar = +Dano!)  •  C/K: Kunai (quebre caixas!)' },
          { col: 14, row: 15, text: 'Acerte 3 golpes nos inimigos e aperte Q/H para curar +2♥!  •  B/E: Lojinha!' }
        ],
        exits: [
          { side: 'right', minTile: 13, maxTile: 15, toRoom: 'fase1_campo', spawnCol: 2.2, spawnRow: 14.5 }
        ]
      },

      fase1_campo: {
        id: 'fase1_campo',
        phase: 1,
        title: 'Fase 1 · Campo dos Zé Florildos',
        zone: 'fase1',
        gx: 1,
        gy: 1,
        // 38 cols x 18 rows
        map: [
          '######################################',
          '######################################',
          '##..................................##',
          '##..................................##',
          '##..................................##',
          '##......................======......##',
          '##..................................##',
          '##...........=====..................##',
          '##..................................##',
          '##..................................##',
          '##.....=====........................##',
          '##..................................##',
          '......................................',
          '.............=====.........=====......',
          '......................................',
          '......................................',
          '######################################',
          '######################################'
        ],
        checkpoints: [],
        crates: [
          { id: 'c_1b_1', col: 15, row: 12 },
          { id: 'c_1b_2', col: 30, row: 15 }
        ],
        pickups: [
          {
            id: 'hp_campo_dash',
            type: 'maxHp',
            amount: 1,
            col: 26.5,
            row: 4,
            title: '+1 CORAÇÃO MÁXIMO!',
            subtitle: 'Alcançado com o Dash no Campo!'
          }
        ],
        enemies: [
          { type: 'ze_florildo', col: 12, row: 15, minCol: 7, maxCol: 17 },
          { type: 'ze_florildo', col: 21, row: 15, minCol: 17, maxCol: 26 },
          { type: 'ze_florildo', col: 32, row: 15, minCol: 26, maxCol: 35 }
        ],
        signs: [
          { col: 8, row: 15, text: 'Plataforma distante lá em cima! Volte depois que pegar o DASH!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'fase1_vale', spawnCol: 31.3, spawnRow: 14.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'fase1_dash', spawnCol: 2.2, spawnRow: 14.5 }
        ]
      },

      fase1_dash: {
        id: 'fase1_dash',
        phase: 1,
        title: 'Fase 1 · Santuário do Dash',
        zone: 'fase1',
        gx: 2,
        gy: 1,
        // 42 cols x 18 rows
        // Altar do DASH at col 16, row 15.
        // Wide Dash chasm from col 22 to col 31 (9 tiles! Jump+Dash from col 21 to col 31 on row 12!).
        // If you fall into the pit below (row 15), stairs on left let you climb back up cleanly.
        // Bonus HP Max reachable with Dash on upper ledge (col 34, row 6)!
        map: [
          '##########################################',
          '##########################################',
          '##......................................##',
          '##......................................##',
          '##......................................##',
          '##......................................##',
          '##..............................======..##',
          '##......................................##',
          '##......................................##',
          '##..................=====...............##',
          '##......................................##',
          '##......................................##',
          '.................#####.......######.....##',
          '.............====#####.......######====.##',
          '.................#####===....##...........',
          '.................#####.......##...........',
          '##########################################',
          '##########################################'
        ],
        checkpoints: [
          { id: 'cp_dash', col: 10, row: 15, label: 'Santuário do Dash' }
        ],
        crates: [
          { id: 'c_1c_1', col: 6, row: 15 },
          { id: 'c_1c_2', col: 35, row: 15 }
        ],
        pickups: [
          {
            id: 'ability_dash',
            type: 'ability',
            ability: 'dash',
            col: 19,
            row: 11,
            title: 'HABILIDADE: DASH!',
            subtitle: 'Aperte SHIFT / L para dar Dash! Movimentação turbinada!'
          },
          {
            id: 'hp_dash_bonus',
            type: 'maxHp',
            amount: 1,
            col: 33,
            row: 5,
            title: '+1 CORAÇÃO MÁXIMO!',
            subtitle: 'Recompensa do Dash no Santuário!'
          }
        ],
        enemies: [
          { type: 'ze_florildo', col: 7, row: 15, minCol: 3, maxCol: 13 },
          { type: 'ze_florildo', col: 15, row: 15, minCol: 11, maxCol: 16 }
        ],
        signs: [
          { col: 14, row: 15, text: 'Pegue o DASH ali em cima e salte + SHIFT para cruzar até a FASE 2!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'fase1_campo', spawnCol: 35.2, spawnRow: 14.5 },
          { side: 'right', minTile: 14, maxTile: 15, toRoom: 'fase2_ponte', spawnCol: 2.2, spawnRow: 14.5 }
        ]
      },

      // ================================================================
      // FASE 2 — POMAR DAS MANGAS LUTADORAS
      // (Zé Florildos + Mangas Lutadoras · Sem habilidade nova · HP Max Maiores + Dano!)
      // ================================================================
      fase2_ponte: {
        id: 'fase2_ponte',
        phase: 2,
        title: 'Fase 2 · Ponte das Mangas',
        zone: 'fase2',
        gx: 3,
        gy: 1,
        // 40 cols x 18 rows
        map: [
          '########################################',
          '########################################',
          '##....................................##',
          '##....................................##',
          '##....................................##',
          '##....................................##',
          '##.........................=======....##',
          '##....................................##',
          '##............======..................##',
          '##....................................##',
          '##....................................##',
          '##.....=====..........................##',
          '........................................',
          '................=====.......=====.......',
          '........................................',
          '........................................',
          '########################################',
          '########################################'
        ],
        checkpoints: [
          { id: 'cp_ponte', col: 5, row: 15, label: 'Entrada da Fase 2' }
        ],
        crates: [
          { id: 'c_2a_1', col: 10, row: 15 },
          { id: 'c_2a_2', col: 18, row: 12 },
          { id: 'c_2a_3', col: 34, row: 15 }
        ],
        pickups: [
          {
            id: 'hp_ponte_maior',
            type: 'maxHp',
            amount: 2,
            col: 28.5,
            row: 5,
            title: '+2 CORAÇÕES MÁXIMOS!',
            subtitle: 'HP Max Maior da Fase 2!'
          }
        ],
        enemies: [
          { type: 'ze_florildo', col: 13, row: 15, minCol: 8, maxCol: 18 },
          { type: 'manga_lutadora', col: 23, row: 15, minCol: 17, maxCol: 29 },
          { type: 'manga_lutadora', col: 33, row: 15, minCol: 27, maxCol: 37 }
        ],
        signs: [
          { col: 7, row: 15, text: 'FASE 2! Cuidado com as MANGAS LUTADORAS! Lembre da Lojinha [B/E]!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'fase1_dash', spawnCol: 39.2, spawnRow: 14.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'fase2_dojo', spawnCol: 2.2, spawnRow: 14.5 }
        ]
      },

      fase2_dojo: {
        id: 'fase2_dojo',
        phase: 2,
        title: 'Fase 2 · Dojo das Mangas',
        zone: 'fase2',
        gx: 4,
        gy: 1,
        // 42 cols x 18 rows
        map: [
          '##########################################',
          '##########################################',
          '##......................................##',
          '##......................................##',
          '##......................................##',
          '##................========..............##',
          '##......................................##',
          '##......................................##',
          '##....======................======......##',
          '##......................................##',
          '##......................................##',
          '##...........======......======.........##',
          '..........................................',
          '......=====....................=====......',
          '..........................................',
          '..........................................',
          '##########################################',
          '##########################################'
        ],
        checkpoints: [],
        crates: [
          { id: 'c_2b_1', col: 8, row: 12 },
          { id: 'c_2b_2', col: 21, row: 15 },
          { id: 'c_2b_3', col: 34, row: 12 }
        ],
        pickups: [
          {
            id: 'dmg_dojo_katana',
            type: 'damage',
            amount: 6,
            col: 20,
            row: 4,
            title: 'AUMENTO DE DANO (+6)!',
            subtitle: 'Katana & Kunais muito mais fortes!'
          }
        ],
        enemies: [
          { type: 'manga_lutadora', col: 14, row: 15, minCol: 7, maxCol: 20 },
          { type: 'ze_florildo', col: 23, row: 15, minCol: 18, maxCol: 29 },
          { type: 'manga_lutadora', col: 33, row: 15, minCol: 26, maxCol: 38 },
          { type: 'ze_florildo', col: 14, row: 10, minCol: 11, maxCol: 16 }
        ],
        signs: [
          { col: 5, row: 15, text: 'Dica: SEGURE o botão de Katanada depois de atacar para causar SUPER DANO!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'fase2_ponte', spawnCol: 37.2, spawnRow: 14.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'fase2_terraco', spawnCol: 2.2, spawnRow: 14.5 }
        ]
      },

      fase2_terraco: {
        id: 'fase2_terraco',
        phase: 2,
        title: 'Fase 2 · Terraço Dourado',
        zone: 'fase2',
        gx: 5,
        gy: 1,
        // 38 cols x 18 rows
        map: [
          '######################################',
          '######################################',
          '##..................................##',
          '##..................................##',
          '##..................................##',
          '##..................................##',
          '##.......======.....................##',
          '##..................................##',
          '##..................======..........##',
          '##..................................##',
          '##..................................##',
          '##..........................=====...##',
          '......................................',
          '...........=====......=====...........',
          '......................................',
          '......................................',
          '######################################',
          '######################################'
        ],
        checkpoints: [
          { id: 'cp_terraco', col: 33, row: 15, label: 'Terraço Dourado' }
        ],
        crates: [
          { id: 'c_2c_1', col: 13, row: 12 },
          { id: 'c_2c_2', col: 25, row: 15 }
        ],
        pickups: [
          {
            id: 'hp_terraco_maior',
            type: 'maxHp',
            amount: 2,
            col: 10,
            row: 5,
            title: '+2 CORAÇÕES MÁXIMOS!',
            subtitle: 'HP Max Maior do Terraço!'
          }
        ],
        enemies: [
          { type: 'manga_lutadora', col: 12, row: 15, minCol: 6, maxCol: 18 },
          { type: 'ze_florildo', col: 20, row: 15, minCol: 15, maxCol: 25 },
          { type: 'manga_lutadora', col: 28, row: 15, minCol: 22, maxCol: 32 }
        ],
        signs: [
          { col: 30, row: 15, text: 'À direita: FASE 3 — O Ringue do Ovo Jonas Boxeador!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'fase2_dojo', spawnCol: 39.2, spawnRow: 14.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'fase3_salto', spawnCol: 2.2, spawnRow: 14.5 }
        ]
      },

      // ================================================================
      // FASE 3 — RINGUE DOS OVOS (Ovo Jonas Boxeador + DOUBLE JUMP!)
      // ================================================================
      fase3_salto: {
        id: 'fase3_salto',
        phase: 3,
        title: 'Fase 3 · Ringue do Salto',
        zone: 'fase3',
        gx: 6,
        gy: 1,
        // 38 cols x 18 rows
        // Top exit at cols 26..31 (row 0-1 open) reachable ONLY with DOUBLE JUMP!
        // Steps on right: floor 15 -> ledge 10 (5 tiles! needs Double Jump) -> ledge 5 (5 tiles! needs Double Jump) -> top exit!
        map: [
          '##########################......######',
          '##########################......######',
          '##..................................##',
          '##..................................##',
          '##..................................##',
          '##.........................======...##',
          '##..................................##',
          '##..................................##',
          '##..................................##',
          '##..................................##',
          '##..................======..........##',
          '##..................................##',
          '....................................##',
          '........=====.......................##',
          '....................................##',
          '....................................##',
          '######################################',
          '######################################'
        ],
        checkpoints: [
          { id: 'cp_fase3', col: 6, row: 15, label: 'Ringue do Salto' }
        ],
        crates: [
          { id: 'c_3a_1', col: 10, row: 12 },
          { id: 'c_3a_2', col: 32, row: 15 }
        ],
        pickups: [
          {
            id: 'ability_doubleJump',
            type: 'ability',
            ability: 'doubleJump',
            col: 28.5,
            row: 14.8,
            title: 'HABILIDADE: DOUBLE JUMP!',
            subtitle: 'Pule de novo no ar! Suba pelas plataformas altas acima!'
          }
        ],
        enemies: [
          { type: 'ovo_jonas', col: 19, row: 15, minCol: 11, maxCol: 27 }
        ],
        signs: [
          { col: 8, row: 15, text: 'Cuidado com o OVO JONAS BOXEADOR! Pule o Pisão e fuja do Hulk Esmaga!' },
          { col: 25, row: 15, text: 'Pegue o DOUBLE JUMP e escale até o topo!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'fase2_terraco', spawnCol: 35.2, spawnRow: 14.5 },
          { side: 'top', minTile: 26, maxTile: 31, toRoom: 'fase3_pico', spawnCol: 7.5, spawnRow: 11.8 }
        ]
      },

      fase3_pico: {
        id: 'fase3_pico',
        phase: 3,
        title: 'Fase 3 · Pico dos Ovos',
        zone: 'fase3',
        gx: 6,
        gy: 0,
        // 40 cols x 18 rows
        // Bottom exit at cols 4..9 back to fase3_salto!
        map: [
          '########################################',
          '########################################',
          '##....................................##',
          '##....................................##',
          '##....................................##',
          '##.................======.............##',
          '##....................................##',
          '##....................................##',
          '##.........=====...........=====......##',
          '##....................................##',
          '##....................................##',
          '##....................................##',
          '##......................................',
          '##....======............................',
          '##......................................',
          '##......................................',
          '####......##############################',
          '####......##############################'
        ],
        checkpoints: [],
        crates: [
          { id: 'c_3b_1', col: 11, row: 7 },
          { id: 'c_3b_2', col: 29, row: 7 },
          { id: 'c_3b_3', col: 34, row: 15 }
        ],
        pickups: [
          {
            id: 'hp_pico_maior',
            type: 'maxHp',
            amount: 2,
            col: 20,
            row: 4,
            title: '+2 CORAÇÕES MÁXIMOS!',
            subtitle: 'Tesouro do Pico dos Ovos!'
          }
        ],
        enemies: [
          { type: 'ovo_jonas', col: 17, row: 15, minCol: 11, maxCol: 23 },
          { type: 'manga_lutadora', col: 25, row: 15, minCol: 20, maxCol: 30 },
          { type: 'ovo_jonas', col: 32, row: 15, minCol: 25, maxCol: 37 }
        ],
        signs: [
          { col: 12, row: 15, text: 'Use DOUBLE JUMP + DASH para dominar os Ovos Jonas!' }
        ],
        exits: [
          { side: 'bottom', minTile: 4, maxTile: 9, toRoom: 'fase3_salto', spawnCol: 28.5, spawnRow: 3.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'fase3_portao', spawnCol: 2.2, spawnRow: 14.5 }
        ]
      },

      fase3_portao: {
        id: 'fase3_portao',
        phase: 3,
        title: 'Fase 3 · Portão do Golem',
        zone: 'fase3',
        gx: 7,
        gy: 0,
        // 32 cols x 18 rows
        map: [
          '################################',
          '################################',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '................................',
          '...........======...............',
          '................................',
          '................................',
          '################################',
          '################################'
        ],
        checkpoints: [
          { id: 'cp_portao', col: 9, row: 15, label: 'Portão do Golem (Checkpoint Final)' }
        ],
        crates: [
          { id: 'c_3c_1', col: 16, row: 15 },
          { id: 'c_3c_2', col: 19, row: 15 },
          { id: 'c_3c_3', col: 22, row: 15 }
        ],
        pickups: [],
        enemies: [],
        signs: [
          { col: 13, row: 15, text: 'CHEFE FINAL À FRENTE! Abra a Loja [B/E] para melhorar Dano/Vida e pegue Kunais!' },
          { col: 26, row: 15, text: 'Dica do Golem: ele fica no fundo e SÓ TOMA DANO NA CABEÇA! Use Double Jump!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'fase3_pico', spawnCol: 37.2, spawnRow: 14.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'arena_golem', spawnCol: 5.5, spawnRow: 14.0 }
        ]
      },

      // ================================================================
      // BOSS FINAL — ARENA DO GOLEM DE PEDRA (+ SOPHIE!)
      // ================================================================
      arena_golem: {
        id: 'arena_golem',
        phase: 4,
        title: 'Arena do Golem de Pedra',
        zone: 'boss',
        gx: 8,
        gy: 0,
        isBossRoom: true,
        // 32 cols x 18 rows (fits exact 960x540 viewport!)
        // Floor is rows 15-16 (Wait: row 15..16 = y 450..510, with segments managed dynamically by Golem!)
        // Actually rows 15-16 solid floor tiles across cols 2..29 (28 tiles = 7 segments of 4 tiles each!)
        // Wait: 7 segments x 4 tiles = 28 tiles (cols 2..29)!
        // Let's check center segment #3: cols 14..17 (4 tiles = 120px) — wait, for Phase 3 single platform,
        // making the center segment slightly wider (e.g. 8 tiles = 240px) makes jumping over Bengalada de Vó
        // & dodging Lata de Sardinha feel WAY more fun and fair!
        // Let's make 7 segments across cols 2..29:
        // seg 0: cols 2..5 (4 tiles)
        // seg 1: cols 6..8 (3 tiles)
        // seg 2: cols 9..11 (3 tiles)
        // seg 3 (CENTER!): cols 12..19 (8 tiles = 240px wide! Perfect single platform for Phase 3 + Sophie!)
        // seg 4: cols 20..22 (3 tiles)
        // seg 5: cols 23..25 (3 tiles)
        // seg 6: cols 26..29 (4 tiles)
        // Total = 4+3+3+8+3+3+4 = 28 tiles (cols 2..29)!
        map: [
          '################################',
          '################################',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          'BB............................##',
          'BB............................##',
          'BB............................##',
          '################################',
          '################################',
          '##............................##'
        ],
        checkpoints: [],
        crates: [
          { id: 'c_boss_1', col: 15.5, row: 14 }
        ],
        pickups: [],
        enemies: [],
        signs: [],
        exits: [
          { side: 'left', minTile: 12, maxTile: 14, toRoom: 'fase3_portao', spawnCol: 29.2, spawnRow: 14.5 }
        ]
      }
    };

    // Compile grids & metadata
    Object.keys(rooms).forEach((id) => {
      const r = rooms[id];
      r.rows = r.map.length;
      r.cols = r.map[0].length;
      r.width = r.cols * DH.TILE;
      r.height = r.rows * DH.TILE;
      r.grid = r.map.map((line) => line.split(''));
      r.bossLocked = false;
      r.zoneData = ZONES[r.zone];
    });

    return rooms;
  }

  // Boss Arena 7 Floor Segments (cols 2..29, rows 15..16)
  DH.BOSS_FLOOR_SEGMENTS = [
    { id: 0, minCol: 2,  maxCol: 5  },
    { id: 1, minCol: 6,  maxCol: 8  },
    { id: 2, minCol: 9,  maxCol: 11 },
    { id: 3, minCol: 12, maxCol: 19 }, // Wide Center Platform (remains in Phase 3 & Sophie!)
    { id: 4, minCol: 20, maxCol: 22 },
    { id: 5, minCol: 23, maxCol: 25 },
    { id: 6, minCol: 26, maxCol: 29 }
  ];

  DH.ZONES = ZONES;
  DH.buildRooms = buildRooms;
})(window.DH = window.DH || {});
