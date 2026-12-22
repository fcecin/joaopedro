(function (GV) {
  'use strict';

  GV.TILE = 30;
  GV.VIEW_W = 960;
  GV.VIEW_H = 540;

  const ZONES = {
    kitchen: {
      name: 'Cozinha Antiga',
      music: 'explore',
      bgTop: '#1b1429',
      bgBot: '#2e1f3a',
      tileFill: '#4d3a4b',
      tileTop: '#7a5c70',
      tileEdge: '#2a1d2b',
      platColor: '#c99352',
      accent: '#ffcf6b',
      ambient: 'dust'
    },
    fridge: {
      name: 'Porão da Geladeira',
      music: 'fridge',
      bgTop: '#0d1b2d',
      bgBot: '#183452',
      tileFill: '#2f587a',
      tileTop: '#7ec8f2',
      tileEdge: '#152e45',
      platColor: '#8ad8ff',
      accent: '#7ce8ff',
      ambient: 'snow'
    },
    pantry: {
      name: 'Despensa Alta',
      music: 'explore',
      bgTop: '#231712',
      bgBot: '#3f281b',
      tileFill: '#61412b',
      tileTop: '#9c6e49',
      tileEdge: '#362114',
      platColor: '#d9a15b',
      accent: '#ffd580',
      ambient: 'dust'
    },
    spice: {
      name: 'Ala dos Temperos',
      music: 'spice',
      bgTop: '#260f16',
      bgBot: '#4a1b1f',
      tileFill: '#662b2c',
      tileTop: '#b84f3b',
      tileEdge: '#381316',
      platColor: '#e88348',
      accent: '#ff7b47',
      ambient: 'ember'
    },
    throne: {
      name: 'Antecâmara Real',
      music: 'spice',
      bgTop: '#1c0b1c',
      bgBot: '#381228',
      tileFill: '#4d2038',
      tileTop: '#9c4365',
      tileEdge: '#260c1b',
      platColor: '#d9a441',
      accent: '#ffd84d',
      ambient: 'ember'
    },
    boss: {
      name: 'Trono da Banana',
      music: 'boss1',
      bgTop: '#170714',
      bgBot: '#350d20',
      tileFill: '#441a2e',
      tileTop: '#c48f36',
      tileEdge: '#210915',
      platColor: '#e8b948',
      accent: '#ff4242',
      ambient: 'ember'
    }
  };

  function buildRooms() {
    const rooms = {
      gaveta: {
        id: 'gaveta',
        title: 'Gaveta dos Talheres',
        zone: 'kitchen',
        gx: 0,
        gy: 1,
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
          '##..............=====.........##',
          '##..............................',
          '##.......=====........====......',
          '##..............................',
          '##..............................',
          '################################',
          '################################'
        ],
        checkpoints: [],
        pickups: [
          { id: 'gaveta_heal1', type: 'heal', col: 18, row: 10 }
        ],
        enemies: [
          { type: 'toast', col: 15, row: 15, minCol: 10, maxCol: 20 },
          { type: 'grape', col: 25, row: 15, minCol: 21, maxCol: 29 }
        ],
        signs: [
          { col: 5, row: 15, text: 'A TÃO DESEJADA BANANA foi levada! Siga para a direita!' },
          { col: 18, row: 15, text: 'X / J: Garfada! No ar + Baixo + Ataque faz POGO!' }
        ],
        exits: [
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'pia', spawnCol: 2.4, spawnRow: 14.5 }
        ]
      },

      pia: {
        id: 'pia',
        title: 'Salão da Pia',
        zone: 'kitchen',
        gx: 1,
        gy: 1,
        map: [
          '################....################',
          '################....################',
          '##................................##',
          '##................................##',
          '##................................##',
          '##.............======.............##',
          '##................................##',
          '##................................##',
          '##............========............##',
          '##................................##',
          '##................................##',
          '##................................##',
          '....................................',
          '........=====..........=====........',
          '....................................',
          '....................................',
          '################....################',
          '################....################'
        ],
        checkpoints: [
          { id: 'cp_pia', col: 6, row: 15, label: 'Fogão da Pia' }
        ],
        pickups: [],
        enemies: [
          { type: 'toast', col: 27, row: 15, minCol: 22, maxCol: 32 }
        ],
        signs: [
          { col: 11, row: 12, text: '↑ Despensa Alta (Precisa de Pulo Duplo!)' },
          { col: 14, row: 15, text: '↓ Porão da Geladeira' },
          { col: 32, row: 15, text: '→ Túnel do Micro-ondas' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'gaveta', spawnCol: 29.5, spawnRow: 14.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'microondas', spawnCol: 2.4, spawnRow: 14.5 },
          { side: 'down', minTile: 16, maxTile: 19, toRoom: 'geladeira', spawnCol: 17.5, spawnRow: 2.5 },
          { side: 'up', minTile: 16, maxTile: 19, toRoom: 'despensa', spawnCol: 21.0, spawnRow: 14.5 }
        ]
      },

      geladeira: {
        id: 'geladeira',
        title: 'Porão da Geladeira',
        zone: 'fridge',
        gx: 1,
        gy: 2,
        map: [
          '################....################',
          '################....################',
          '##................................##',
          '##................................##',
          '##..............====..............##',
          '##................................##',
          '##................................##',
          '##................................##',
          '##..............====..............##',
          '##................................##',
          '##................................##',
          '##.======.........................##',
          '##..............====................',
          '##........====......................',
          '##..................................',
          '##..................................',
          '#######################^^^^#########',
          '####################################'
        ],
        checkpoints: [],
        pickups: [
          {
            id: 'ability_doubleJump',
            type: 'doubleJump',
            col: 5.5,
            row: 10,
            title: 'PULO DUPLO DESBLOQUEADO!',
            subtitle: 'Pule outra vez no ar para alcançar a Despensa Alta!'
          }
        ],
        enemies: [
          { type: 'ice', col: 12, row: 15, minCol: 4, maxCol: 20 },
          { type: 'grape', col: 30, row: 15, minCol: 27, maxCol: 34 }
        ],
        signs: [
          { col: 21, row: 15, text: '← Altar Congelado   |   → Câmara Secreta' }
        ],
        exits: [
          { side: 'up', minTile: 16, maxTile: 19, toRoom: 'pia', spawnCol: 13.5, spawnRow: 14.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'camara', spawnCol: 2.4, spawnRow: 14.5 }
        ]
      },

      camara: {
        id: 'camara',
        title: 'Câmara Congelada',
        zone: 'fridge',
        gx: 2,
        gy: 2,
        map: [
          '################################',
          '################################',
          '##............................##',
          '##............................##',
          '##............................##',
          '##............................##',
          '##...........======...........##',
          '##............................##',
          '##............................##',
          '##.....................#########',
          '##.....................#########',
          '##.....====.....====...W......##',
          '.......................W......##',
          '.......................W......##',
          '.......................W......##',
          '.......................W......##',
          '######^^^^######^^^^############',
          '################################'
        ],
        checkpoints: [],
        pickups: [
          {
            id: 'hp_camara',
            type: 'maxHp',
            col: 15.5,
            row: 5,
            title: '+2 CORAÇÕES MÁXIMOS!',
            subtitle: 'Garfo temperado em aço gelado!'
          },
          {
            id: 'sharp_prongs',
            type: 'sharpProngs',
            col: 27,
            row: 15,
            title: 'DENTES AFIADOS!',
            subtitle: 'Suas garfadas agora causam +50% de dano!'
          }
        ],
        enemies: [
          { type: 'ice', col: 13, row: 15, minCol: 10, maxCol: 15 },
          { type: 'pepper', col: 18, row: 8, minCol: 10, maxCol: 21 }
        ],
        signs: [
          { col: 21, row: 15, text: 'Teia Grossa! Rasgue com DASH ESPETADO!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'geladeira', spawnCol: 33.5, spawnRow: 14.5 }
        ]
      },

      despensa: {
        id: 'despensa',
        title: 'Despensa Alta',
        zone: 'pantry',
        gx: 1,
        gy: 0,
        map: [
          '########################################',
          '########################################',
          '##....................................##',
          '##....................................##',
          '##....................................##',
          '##....................................##',
          '##....................................##',
          '##......=====...=====...=====.........##',
          '##..............................======##',
          '##.........................###........##',
          '##..====...................###........##',
          '##..........................W.........##',
          '##..........................W.........##',
          '##.......====...............W.........##',
          '##..........................W.........##',
          '##..........................W.........##',
          '################....####################',
          '################....####################'
        ],
        checkpoints: [],
        pickups: [
          {
            id: 'ability_dash',
            type: 'dash',
            col: 35,
            row: 7,
            title: 'DASH ESPETADO DESBLOQUEADO!',
            subtitle: 'Aperte SHIFT / K / C para voar e rasgar teias grossas!'
          },
          { id: 'despensa_heal', type: 'heal', col: 21, row: 6 }
        ],
        enemies: [
          { type: 'spider', col: 10, row: 6, minCol: 8, maxCol: 12 },
          { type: 'pepper', col: 23, row: 5, minCol: 15, maxCol: 29 },
          { type: 'toast', col: 24, row: 15, minCol: 21, maxCol: 27 }
        ],
        signs: [
          { col: 32, row: 15, text: 'Teste seu DASH (Shift / K / C) nesta teia!' },
          { col: 12, row: 15, text: 'Suba pelas prateleiras à esquerda!' }
        ],
        exits: [
          { side: 'down', minTile: 16, maxTile: 19, toRoom: 'pia', spawnCol: 17.5, spawnRow: 3.5 }
        ]
      },

      microondas: {
        id: 'microondas',
        title: 'Túnel do Micro-ondas',
        zone: 'spice',
        gx: 2,
        gy: 1,
        map: [
          '########################################',
          '########################################',
          '##................##..................##',
          '##................##..................##',
          '##................##..................##',
          '##................##..................##',
          '##......======....##..................##',
          '##................##..................##',
          '##................##..................##',
          '##................##..................##',
          '##................##..................##',
          '##...====.........WW..................##',
          '..................WW....................',
          '..................WW.....===............',
          '..................WW....................',
          '..................WW....................',
          '#####################^^^^^^^^###########',
          '########################################'
        ],
        checkpoints: [],
        pickups: [
          {
            id: 'hp_microondas',
            type: 'maxHp',
            col: 10.5,
            row: 5,
            title: '+2 CORAÇÕES MÁXIMOS!',
            subtitle: 'Energia quente do micro-ondas!'
          }
        ],
        enemies: [
          { type: 'toast', col: 12, row: 15, minCol: 5, maxCol: 15 },
          { type: 'pepper', col: 11, row: 9, minCol: 5, maxCol: 16 },
          { type: 'spider', col: 34, row: 15, minCol: 30, maxCol: 37 }
        ],
        signs: [
          { col: 15.5, row: 15, text: 'Teia do Boss! Precisa do DASH da Despensa Alta!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'pia', spawnCol: 33.5, spawnRow: 14.5 },
          { side: 'right', minTile: 12, maxTile: 15, toRoom: 'temperos', spawnCol: 2.4, spawnRow: 14.5 }
        ]
      },

      temperos: {
        id: 'temperos',
        title: 'Salão dos Temperos',
        zone: 'spice',
        gx: 3,
        gy: 1,
        map: [
          '####################################',
          '####################################',
          '##................................##',
          '##................................##',
          '##................................##',
          '##...........................====.##',
          '##................................##',
          '##..........======................##',
          '##................................##',
          '##...........................====.##',
          '##....................====........##',
          '##.....====.......................##',
          '..................................##',
          '..............====...........====.##',
          '..................................##',
          '..................................##',
          '########^^^^########^^^^#####....###',
          '#############################....###'
        ],
        checkpoints: [],
        pickups: [
          { id: 'temperos_heal', type: 'heal', col: 15, row: 6 }
        ],
        enemies: [
          { type: 'pepper', col: 11, row: 6, minCol: 6, maxCol: 18 },
          { type: 'spider', col: 16, row: 15, minCol: 13, maxCol: 19 },
          { type: 'pepper', col: 24, row: 8, minCol: 19, maxCol: 28 },
          { type: 'grape', col: 26, row: 15, minCol: 24, maxCol: 28 }
        ],
        signs: [
          { col: 27, row: 15, text: '↓ Antecâmara do Trono da Banana!' }
        ],
        exits: [
          { side: 'left', minTile: 12, maxTile: 15, toRoom: 'microondas', spawnCol: 37.5, spawnRow: 14.5 },
          { side: 'down', minTile: 29, maxTile: 32, toRoom: 'antecamara', spawnCol: 5.5, spawnRow: 2.5 }
        ]
      },

      antecamara: {
        id: 'antecamara',
        title: 'Antecâmara do Trono',
        zone: 'throne',
        gx: 3,
        gy: 2,
        map: [
          '####....########################',
          '####....########################',
          '##............................##',
          '##............................##',
          '##............................##',
          '##..====..............======..##',
          '##............................##',
          '##............................##',
          '##...............=====........##',
          '##..====......................##',
          '##............................##',
          '##..............................',
          '##...........=====..............',
          '##..====........................',
          '##..............................',
          '##..............................',
          '################################',
          '################################'
        ],
        checkpoints: [
          { id: 'cp_trono', col: 15, row: 15, label: 'Altar Pré-Boss' }
        ],
        pickups: [
          {
            id: 'hp_antecamara',
            type: 'maxHp',
            col: 25,
            row: 4,
            title: '+2 CORAÇÕES MÁXIMOS!',
            subtitle: 'Coragem real para enfrentar o Boss!'
          }
        ],
        enemies: [],
        signs: [
          { col: 23, row: 15, text: 'PERIGO! LORDE BANANARANHA guarda a Banana adiante!' }
        ],
        exits: [
          { side: 'up', minTile: 4, maxTile: 7, toRoom: 'temperos', spawnCol: 30.5, spawnRow: 11.5 },
          { side: 'right', minTile: 11, maxTile: 15, toRoom: 'trono', spawnCol: 2.8, spawnRow: 14.5 }
        ]
      },

      trono: {
        id: 'trono',
        title: 'TRONO DA BANANA',
        zone: 'boss',
        gx: 4,
        gy: 2,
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
          'B.............................##',
          'B....=====...........=====....##',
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
          { side: 'left', minTile: 11, maxTile: 15, toRoom: 'antecamara', spawnCol: 29.5, spawnRow: 14.5 }
        ]
      }
    };

    // Parse map strings into mutable 2D char grids and validate dimensions
    Object.values(rooms).forEach((room) => {
      room.rows = room.map.length;
      room.cols = room.map[0].length;
      room.width = room.cols * GV.TILE;
      room.height = room.rows * GV.TILE;
      room.grid = room.map.map((line, r) => {
        if (line.length !== room.cols) {
          throw new Error(`Room ${room.id} row ${r} length ${line.length} != ${room.cols}`);
        }
        return line.split('');
      });
    });

    // Self-check every exit target and spawn tile
    Object.values(rooms).forEach((room) => {
      room.exits.forEach((ex) => {
        const dst = rooms[ex.toRoom];
        if (!dst) throw new Error(`Room ${room.id} exit points to missing room ${ex.toRoom}`);
        const c = Math.floor(ex.spawnCol);
        const r = Math.floor(ex.spawnRow);
        if (r < 0 || r >= dst.rows || c < 0 || c >= dst.cols) {
          throw new Error(`Room ${room.id} -> ${dst.id} spawn out of bounds (${c},${r})`);
        }
        const ch = dst.grid[r][c];
        if (ch === '#' || ch === '^' || ch === 'W') {
          throw new Error(`Room ${room.id} -> ${dst.id} spawns inside solid tile '${ch}' at (${c},${r})`);
        }
      });
    });

    return rooms;
  }

  GV.ZONES = ZONES;
  GV.buildRooms = buildRooms;
})(window.GV = window.GV || {});
