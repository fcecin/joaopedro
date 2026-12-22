(function (CV) {
  'use strict';

  CV.TILE = 30;
  CV.VIEW_W = 960;
  CV.VIEW_H = 540;

  const ZONES = {
    forest: {
      name: 'Lagoa das Capivaras',
      music: 'forest',
      bgTop: '#0f241f',
      bgBot: '#1d4032',
      tileFill: '#3b5741',
      tileTop: '#6ec46e',
      tileEdge: '#1e3022',
      platColor: '#b5844a',
      accent: '#9cf587',
      ambient: 'leaf'
    },
    mushroom: {
      name: 'Bosque dos Cogumelos',
      music: 'forest',
      bgTop: '#1d1229',
      bgBot: '#361f42',
      tileFill: '#4d3357',
      tileTop: '#c45b78',
      tileEdge: '#271730',
      platColor: '#c97b5d',
      accent: '#ff8ea8',
      ambient: 'spore'
    },
    chess: {
      name: 'Ruínas do Xadrez',
      music: 'chess',
      bgTop: '#141724',
      bgBot: '#272c40',
      tileFill: '#494f66',
      tileTop: '#cfd6eb',
      tileEdge: '#1f2333',
      platColor: '#d4b35d',
      accent: '#ffe07d',
      ambient: 'dust'
    },
    orchard: {
      name: 'Torre das Mangas',
      music: 'chess',
      bgTop: '#26140c',
      bgBot: '#4a2614',
      tileFill: '#693c23',
      tileTop: '#f09c3c',
      tileEdge: '#381d0e',
      platColor: '#f5bd4e',
      accent: '#ffcf5c',
      ambient: 'leaf'
    },
    sunset: {
      name: 'Corredor dos Campeões',
      music: 'chess',
      bgTop: '#290e14',
      bgBot: '#521c1d',
      tileFill: '#6b2929',
      tileTop: '#ff7d47',
      tileEdge: '#381214',
      platColor: '#f2a44b',
      accent: '#ff964f',
      ambient: 'ember'
    },
    boss: {
      name: 'Arena do Copo Ciclope',
      music: 'boss1',
      bgTop: '#21090c',
      bgBot: '#471512',
      tileFill: '#5c1f1c',
      tileTop: '#ff9429',
      tileEdge: '#2b0b0a',
      platColor: '#ffb347',
      accent: '#ff3b30',
      ambient: 'ember'
    }
  };

  function buildRooms() {
    const rooms = {
      lagoa: {
        id: 'lagoa',
        title: 'Lagoa das Capivaras',
        zone: 'forest',
        gx: 0,
        gy: 1,
        map: [
          '##################################',
          '##################################',
          '##..............................##',
          '##..............................##',
          '##..............................##',
          '##..............................##',
          '##..............................##',
          '##..............................##',
          '##..............................##',
          '##..............................##',
          '##..............................##',
          '##................=====.........##',
          '##................................',
          '##.......=====...........====.....',
          '##................................',
          '##................................',
          '##################################',
          '##################################'
        ],
        checkpoints: [],
        pickups: [
          { id: 'lagoa_heal', type: 'heal', col: 20, row: 10 }
        ],
        enemies: [
          { type: 'ze_cogumelo', col: 14, row: 15, minCol: 9, maxCol: 20 },
          { type: 'ze_cogumelo', col: 24, row: 15, minCol: 20, maxCol: 28 },
          { type: 'rei_xadrez', col: 29, row: 15, minCol: 25, maxCol: 32 }
        ],
        signs: [
          { col: 5, row: 15, text: 'Você é a CAPIVARA! X / J: Ataque  •  SHIFT / K / C: Esquiva Precisa!' },
          { col: 16, row: 15, text: 'Cuidado com o Zé Cogumelo (ele pisa em cima!) e o Rei do Xadrez!' }
        ],
        exits: [
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'bosque', spawnCol: 2.3, spawnRow: 14.5 }
        ]
      },

      bosque: {
        id: 'bosque',
        title: 'Bosque dos Cogumelos',
        zone: 'mushroom',
        gx: 1,
        gy: 1,
        map: [
          '####################################',
          '####################################',
          '##................................##',
          '##..............#....#............##',
          '##..............#....#............##',
          '##........######.....#............##',
          '##..............#....#............##',
          '##..............#....#............##',
          '##..............#....#............##',
          '##..............#....#............##',
          '##..............#....#............##',
          '##..............#....#............##',
          '....................................',
          '........====.............=====......',
          '....................................',
          '....................................',
          '####################################',
          '####################################'
        ],
        checkpoints: [
          { id: 'cp_bosque', col: 6, row: 15, label: 'Fogueira do Bosque' }
        ],
        pickups: [
          {
            id: 'hp_bosque',
            type: 'maxHp',
            col: 11.5,
            row: 4,
            title: '+2 CORAÇÕES MÁXIMOS!',
            subtitle: 'Segredo das paredes do Bosque!'
          }
        ],
        enemies: [
          { type: 'ze_cogumelo', col: 14, row: 15, minCol: 10, maxCol: 21 },
          { type: 'super_manga', col: 25, row: 15, minCol: 20, maxCol: 30 },
          { type: 'rei_xadrez', col: 32, row: 15, minCol: 27, maxCol: 34 }
        ],
        signs: [
          { col: 12, row: 15, text: 'Paredes altas acima! Volte quando souber AGARRAR NAS PAREDES!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'lagoa', spawnCol: 31.3, spawnRow: 14.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'xadrez', spawnCol: 2.3, spawnRow: 14.5 }
        ]
      },

      xadrez: {
        id: 'xadrez',
        title: 'Ruínas do Xadrez',
        zone: 'chess',
        gx: 2,
        gy: 1,
        map: [
          '#####################....#############',
          '#####################....#############',
          '##..................#....#..........##',
          '##..................#....#..........##',
          '##..................#....#..........##',
          '##..................#....#..........##',
          '##..................#....#..........##',
          '##..................#....#..........##',
          '##..................#....#..........##',
          '##..................#....#..........##',
          '##..................#....#..........##',
          '##.....=====........#....#..........##',
          '....................................##',
          '.............====............====...##',
          '....................................##',
          '....................................##',
          '######################################',
          '######################################'
        ],
        checkpoints: [],
        pickups: [
          {
            id: 'ability_wallCling',
            type: 'wallCling',
            col: 33,
            row: 12,
            title: 'AGARRAR NAS PAREDES DESBLOQUEADO!',
            subtitle: 'Encoste na parede no ar e aperte PULAR para escalar a chaminé!'
          },
          { id: 'xadrez_heal', type: 'heal', col: 9, row: 10 }
        ],
        enemies: [
          { type: 'rei_xadrez', col: 13, row: 15, minCol: 7, maxCol: 19 },
          { type: 'ze_cogumelo', col: 21, row: 15, minCol: 16, maxCol: 26 },
          { type: 'super_manga', col: 29, row: 15, minCol: 24, maxCol: 34 }
        ],
        signs: [
          { col: 23, row: 15, text: '↑ Torre das Mangas! Pegue AGARRAR NAS PAREDES à direita e escale!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'bosque', spawnCol: 33.3, spawnRow: 14.5 },
          { side: 'up', minTile: 21, maxTile: 24, toRoom: 'torre', spawnCol: 18.0, spawnRow: 14.5 }
        ]
      },

      torre: {
        id: 'torre',
        title: 'Torre das Mangas',
        zone: 'orchard',
        gx: 2,
        gy: 0,
        map: [
          '######################################',
          '######################################',
          '##..................................##',
          '##.........#........................##',
          '##.........#........................##',
          '##..#####..#........................##',
          '##......#..#........................##',
          '##......#..#..............#.........##',
          '##......#..#..............#.........##',
          '##......#..#....====......#.........##',
          '##......#..#..............#.........##',
          '##.........#..............#.....====##',
          '##....................................',
          '##.............====...................',
          '##....................................',
          '##....................................',
          '#####################....###^^^^######',
          '#####################....#############'
        ],
        checkpoints: [],
        pickups: [
          {
            id: 'sharp_claws',
            type: 'sharpClaws',
            col: 4.5,
            row: 4,
            title: 'GARRAS DE CAPIVARA AFIADAS!',
            subtitle: 'Seus ataques agora causam +45% de dano!'
          },
          { id: 'torre_heal', type: 'heal', col: 17.5, row: 8 }
        ],
        enemies: [
          { type: 'super_manga', col: 14, row: 15, minCol: 9, maxCol: 19 },
          { type: 'ze_cogumelo', col: 34, row: 15, minCol: 32, maxCol: 36 },
          { type: 'rei_xadrez', col: 29, row: 15, minCol: 26, maxCol: 36 },
          { type: 'super_manga', col: 33, row: 10, minCol: 32, maxCol: 36 }
        ],
        signs: [
          { col: 17, row: 15, text: 'Use AGARRAR NAS PAREDES (pule entre paredes!) para pegar o segredo à esquerda ou seguir à direita!' }
        ],
        exits: [
          { side: 'down', minTile: 21, maxTile: 24, toRoom: 'xadrez', spawnCol: 22.5, spawnRow: 2.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'corredor', spawnCol: 2.3, spawnRow: 14.5 }
        ]
      },

      corredor: {
        id: 'corredor',
        title: 'Corredor dos Campeões',
        zone: 'sunset',
        gx: 3,
        gy: 0,
        map: [
          '######################################',
          '######################################',
          '##..................................##',
          '##..............#....#..............##',
          '##..............#....#..............##',
          '##..............#....#####..........##',
          '##..............#...................##',
          '##..............#...................##',
          '##..............#...................##',
          '##..............#...................##',
          '##..............#...................##',
          '##.....====.....#...................##',
          '......................................',
          '.........................====.........',
          '......................................',
          '......................................',
          '######################################',
          '######################################'
        ],
        checkpoints: [
          { id: 'cp_preboss', col: 31, row: 15, label: 'Altar Pré-Boss' }
        ],
        pickups: [
          {
            id: 'hp_corredor',
            type: 'maxHp',
            col: 23.5,
            row: 4,
            title: '+2 CORAÇÕES MÁXIMOS!',
            subtitle: 'Pronto para encarar o Copo de Suco!'
          }
        ],
        enemies: [
          { type: 'ze_cogumelo', col: 9, row: 15, minCol: 5, maxCol: 14 },
          { type: 'rei_xadrez', col: 18, row: 15, minCol: 14, maxCol: 23 },
          { type: 'super_manga', col: 25, row: 15, minCol: 20, maxCol: 28 }
        ],
        signs: [
          { col: 34, row: 15, text: 'BOSS ADIANTE! O COPO DE SUCO DE LARANJA (CICLOPE VERMELHO — 3 FASES)!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'torre', spawnCol: 35.3, spawnRow: 14.5 },
          { side: 'right', minTile: 11, maxTile: 15, toRoom: 'arena_suco', spawnCol: 2.8, spawnRow: 14.5 }
        ]
      },

      arena_suco: {
        id: 'arena_suco',
        title: 'ARENA DO COPO CICLOPE',
        zone: 'boss',
        gx: 4,
        gy: 0,
        isBossRoom: true,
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
          'B.............................##',
          'B....=====...........=====....##',
          'B.............................##',
          'B.............................##',
          'B.............................##',
          '################################',
          '################################'
        ],
        checkpoints: [],
        pickups: [],
        enemies: [],
        signs: [],
        exits: [
          { side: 'left', minTile: 11, maxTile: 15, toRoom: 'corredor', spawnCol: 35.3, spawnRow: 14.5 }
        ]
      }
    };

    Object.values(rooms).forEach((room) => {
      room.rows = room.map.length;
      room.cols = room.map[0].length;
      room.width = room.cols * CV.TILE;
      room.height = room.rows * CV.TILE;
      room.grid = room.map.map((line, r) => {
        if (line.length !== room.cols) {
          throw new Error(`Room ${room.id} row ${r} length ${line.length} != ${room.cols}`);
        }
        return line.split('');
      });
    });

    Object.values(rooms).forEach((room) => {
      room.exits.forEach((ex) => {
        const dst = rooms[ex.toRoom];
        if (!dst) throw new Error(`Room ${room.id} missing target ${ex.toRoom}`);
        const c = Math.floor(ex.spawnCol);
        const r = Math.floor(ex.spawnRow);
        if (r < 0 || r >= dst.rows || c < 0 || c >= dst.cols) {
          throw new Error(`Room ${room.id} -> ${dst.id} out of bounds (${c},${r})`);
        }
        const ch = dst.grid[r][c];
        if (ch === '#' || ch === '^') {
          throw new Error(`Room ${room.id} -> ${dst.id} spawns inside '${ch}' at (${c},${r})`);
        }
      });
    });

    return rooms;
  }

  CV.ZONES = ZONES;
  CV.buildRooms = buildRooms;
})(window.CV = window.CV || {});
