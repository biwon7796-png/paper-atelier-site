/* Catalog values supplied in the Gemini Paper & Canvas prototype. See docs/paper-canvas. */
(function(root){'use strict';const api={
  "collections": [
    {
      "id": "PA-PC-01",
      "name": "Fine White Paper",
      "ko": "순백지",
      "desc": "깨끗하고 매끄러운 종이"
    },
    {
      "id": "PA-PC-02",
      "name": "Artist Sketchbook",
      "ko": "스케치북",
      "desc": "흑연과 목탄에 적합한 요철"
    },
    {
      "id": "PA-PC-03",
      "name": "Watercolor Paper",
      "ko": "수채화지",
      "desc": "면섬유와 안료 흡수"
    },
    {
      "id": "PA-PC-04",
      "name": "Fine Art Canvas",
      "ko": "캔버스",
      "desc": "직조 섬유와 물감 질감"
    },
    {
      "id": "PA-PC-05",
      "name": "Kraft & Natural Paper",
      "ko": "자연지",
      "desc": "자연스러운 섬유와 따뜻한 색감"
    },
    {
      "id": "PA-PC-06",
      "name": "Korean Hanji",
      "ko": "한지",
      "desc": "닥섬유와 먹의 농담"
    },
    {
      "id": "PA-PC-07",
      "name": "Transparent Surface",
      "ko": "투명 표면",
      "desc": "배경 없는 독립 예술 자산"
    }
  ],
  "presets": [
    {
      "id": "pc_01",
      "col": "PA-PC-01",
      "name": "Smooth Bristol",
      "ko": "매끄러운 브리스톨지",
      "baseColor": "#FDFDFB",
      "roughness": 0.08,
      "fiberDensity": 0.08,
      "fiberLength": 0.15,
      "fiberAngle": 0,
      "grainSize": 0.45,
      "toothDepth": 0.1,
      "absorption": 0.18,
      "bleed": 0.05,
      "reflectance": 0.85,
      "contrast": 0.15,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 101,
      "recBrush": "PA-BR-01",
      "recBrushName": "볼펜·만년필·마커",
      "recField": "펜화·디자인 스케치"
    },
    {
      "id": "pc_02",
      "col": "PA-PC-01",
      "name": "Premium Drawing Paper",
      "ko": "고급 드로잉지",
      "baseColor": "#FBF9F4",
      "roughness": 0.24,
      "fiberDensity": 0.18,
      "fiberLength": 0.22,
      "fiberAngle": 12,
      "grainSize": 0.65,
      "toothDepth": 0.28,
      "absorption": 0.3,
      "bleed": 0.1,
      "reflectance": 0.68,
      "contrast": 0.26,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 102,
      "recBrush": "PA-BR-03",
      "recBrushName": "연필·색연필",
      "recField": "정밀 소묘·인물화"
    },
    {
      "id": "pc_03",
      "col": "PA-PC-01",
      "name": "Fine Writing Paper",
      "ko": "고급 필기용지",
      "baseColor": "#FAF8F2",
      "roughness": 0.14,
      "fiberDensity": 0.12,
      "fiberLength": 0.2,
      "fiberAngle": 0,
      "grainSize": 0.5,
      "toothDepth": 0.15,
      "absorption": 0.26,
      "bleed": 0.08,
      "reflectance": 0.72,
      "contrast": 0.18,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 103,
      "recBrush": "PA-BR-02",
      "recBrushName": "만년필·캘리그래피",
      "recField": "필사·에세이·손글씨"
    },
    {
      "id": "pc_04",
      "col": "PA-PC-01",
      "name": "Ivory Book Paper",
      "ko": "아이보리 출판용지",
      "baseColor": "#F6F0E2",
      "roughness": 0.22,
      "fiberDensity": 0.2,
      "fiberLength": 0.25,
      "fiberAngle": 5,
      "grainSize": 0.62,
      "toothDepth": 0.24,
      "absorption": 0.36,
      "bleed": 0.14,
      "reflectance": 0.55,
      "contrast": 0.24,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 104,
      "recBrush": "PA-BR-02",
      "recBrushName": "만년필·수채 세필",
      "recField": "단행본 내지·삽화"
    },
    {
      "id": "pc_05",
      "col": "PA-PC-02",
      "name": "Fine Grain",
      "ko": "고운 입자 스케치북",
      "baseColor": "#FAF5EB",
      "roughness": 0.42,
      "fiberDensity": 0.26,
      "fiberLength": 0.25,
      "fiberAngle": 18,
      "grainSize": 0.75,
      "toothDepth": 0.46,
      "absorption": 0.38,
      "bleed": 0.14,
      "reflectance": 0.5,
      "contrast": 0.42,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 205,
      "recBrush": "PA-BR-03",
      "recBrushName": "연필 2H·HB",
      "recField": "인물·식물 스케치"
    },
    {
      "id": "pc_06",
      "col": "PA-PC-02",
      "name": "Medium Grain",
      "ko": "중간 입자 스케치북",
      "baseColor": "#F8F2E6",
      "roughness": 0.64,
      "fiberDensity": 0.35,
      "fiberLength": 0.3,
      "fiberAngle": 25,
      "grainSize": 1.05,
      "toothDepth": 0.68,
      "absorption": 0.45,
      "bleed": 0.18,
      "reflectance": 0.42,
      "contrast": 0.58,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 206,
      "recBrush": "PA-BR-03",
      "recBrushName": "연필 HB·6B·색연필",
      "recField": "소묘·어반 스케치"
    },
    {
      "id": "pc_07",
      "col": "PA-PC-02",
      "name": "Rough Grain",
      "ko": "거친 입자 스케치북",
      "baseColor": "#F5EEE0",
      "roughness": 0.86,
      "fiberDensity": 0.42,
      "fiberLength": 0.35,
      "fiberAngle": 35,
      "grainSize": 1.45,
      "toothDepth": 0.88,
      "absorption": 0.52,
      "bleed": 0.22,
      "reflectance": 0.35,
      "contrast": 0.76,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 207,
      "recBrush": "PA-BR-06",
      "recBrushName": "크레용·파스텔·6B",
      "recField": "표현주의 드로잉"
    },
    {
      "id": "pc_08",
      "col": "PA-PC-02",
      "name": "Charcoal Paper",
      "ko": "목탄 전용지",
      "baseColor": "#F2ECE1",
      "roughness": 0.88,
      "fiberDensity": 0.52,
      "fiberLength": 0.45,
      "fiberAngle": 0,
      "grainSize": 1.35,
      "toothDepth": 0.9,
      "absorption": 0.6,
      "bleed": 0.16,
      "reflectance": 0.28,
      "contrast": 0.8,
      "weaveDensity": 0.38,
      "weaveAngle": 0,
      "seed": 208,
      "recBrush": "PA-BR-05",
      "recBrushName": "목탄·소프트 파스텔",
      "recField": "명암 정물·인체 목탄"
    },
    {
      "id": "pc_09",
      "col": "PA-PC-03",
      "name": "Hot Press",
      "ko": "세목 수채화지",
      "baseColor": "#FCF9F2",
      "roughness": 0.26,
      "fiberDensity": 0.28,
      "fiberLength": 0.3,
      "fiberAngle": 10,
      "grainSize": 0.68,
      "toothDepth": 0.3,
      "absorption": 0.64,
      "bleed": 0.52,
      "reflectance": 0.62,
      "contrast": 0.3,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 309,
      "recBrush": "PA-BR-13",
      "recBrushName": "수채 세필·펜+수채",
      "recField": "보태니컬 세밀화"
    },
    {
      "id": "pc_10",
      "col": "PA-PC-03",
      "name": "Cold Press",
      "ko": "중목 수채화지",
      "baseColor": "#FBF7EE",
      "roughness": 0.68,
      "fiberDensity": 0.42,
      "fiberLength": 0.36,
      "fiberAngle": 22,
      "grainSize": 1.25,
      "toothDepth": 0.72,
      "absorption": 0.74,
      "bleed": 0.76,
      "reflectance": 0.44,
      "contrast": 0.62,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 310,
      "recBrush": "PA-BR-13",
      "recBrushName": "수채화 워시·세필",
      "recField": "꽃 그림·풍경 수채화"
    },
    {
      "id": "pc_11",
      "col": "PA-PC-03",
      "name": "Rough Press",
      "ko": "황목 수채화지",
      "baseColor": "#F8F2E4",
      "roughness": 0.92,
      "fiberDensity": 0.5,
      "fiberLength": 0.44,
      "fiberAngle": 30,
      "grainSize": 1.85,
      "toothDepth": 0.94,
      "absorption": 0.82,
      "bleed": 0.85,
      "reflectance": 0.34,
      "contrast": 0.82,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 311,
      "recBrush": "PA-BR-13",
      "recBrushName": "수채 드라이·워시",
      "recField": "대담한 풍경·거친 번짐"
    },
    {
      "id": "pc_12",
      "col": "PA-PC-03",
      "name": "Handmade Cotton",
      "ko": "수제 면섬유지",
      "baseColor": "#F6EFE0",
      "roughness": 0.8,
      "fiberDensity": 0.72,
      "fiberLength": 0.68,
      "fiberAngle": 48,
      "grainSize": 1.55,
      "toothDepth": 0.84,
      "absorption": 0.9,
      "bleed": 0.92,
      "reflectance": 0.3,
      "contrast": 0.74,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 312,
      "recBrush": "PA-BR-13",
      "recBrushName": "수채화·동양화",
      "recField": "고급 판화·예술 작품집"
    },
    {
      "id": "pc_13",
      "col": "PA-PC-04",
      "name": "Fine Linen",
      "ko": "고운 린넨 캔버스",
      "baseColor": "#F4EFE4",
      "roughness": 0.52,
      "fiberDensity": 0.45,
      "fiberLength": 0.5,
      "fiberAngle": 0,
      "grainSize": 0.78,
      "toothDepth": 0.55,
      "absorption": 0.32,
      "bleed": 0.08,
      "reflectance": 0.46,
      "contrast": 0.56,
      "weaveDensity": 0.72,
      "weaveAngle": 0,
      "seed": 413,
      "recBrush": "PA-BR-14",
      "recBrushName": "유화 둥근붓·평붓",
      "recField": "정밀 유화·초상화"
    },
    {
      "id": "pc_14",
      "col": "PA-PC-04",
      "name": "Medium Linen",
      "ko": "중간 린넨 캔버스",
      "baseColor": "#EFE7D8",
      "roughness": 0.72,
      "fiberDensity": 0.55,
      "fiberLength": 0.55,
      "fiberAngle": 0,
      "grainSize": 1.05,
      "toothDepth": 0.74,
      "absorption": 0.38,
      "bleed": 0.1,
      "reflectance": 0.4,
      "contrast": 0.72,
      "weaveDensity": 0.86,
      "weaveAngle": 0,
      "seed": 414,
      "recBrush": "PA-BR-14",
      "recBrushName": "유화 임파스토·평붓",
      "recField": "정물화·풍경 유화"
    },
    {
      "id": "pc_15",
      "col": "PA-PC-04",
      "name": "Rough Linen",
      "ko": "거친 린넨 캔버스",
      "baseColor": "#E8DEC9",
      "roughness": 0.92,
      "fiberDensity": 0.65,
      "fiberLength": 0.6,
      "fiberAngle": 0,
      "grainSize": 1.42,
      "toothDepth": 0.92,
      "absorption": 0.42,
      "bleed": 0.12,
      "reflectance": 0.32,
      "contrast": 0.88,
      "weaveDensity": 0.96,
      "weaveAngle": 0,
      "seed": 415,
      "recBrush": "PA-BR-14",
      "recBrushName": "유화 임파스토·아크릴",
      "recField": "대작 회화·두터운 질감"
    },
    {
      "id": "pc_16",
      "col": "PA-PC-04",
      "name": "Cotton Canvas",
      "ko": "면 캔버스",
      "baseColor": "#F7F4EC",
      "roughness": 0.64,
      "fiberDensity": 0.48,
      "fiberLength": 0.42,
      "fiberAngle": 0,
      "grainSize": 0.96,
      "toothDepth": 0.66,
      "absorption": 0.44,
      "bleed": 0.12,
      "reflectance": 0.5,
      "contrast": 0.64,
      "weaveDensity": 0.8,
      "weaveAngle": 0,
      "seed": 416,
      "recBrush": "PA-BR-15",
      "recBrushName": "아크릴 평붓·드라이",
      "recField": "현대 추상화·아크릴화"
    },
    {
      "id": "pc_17",
      "col": "PA-PC-05",
      "name": "Light Kraft",
      "ko": "밝은 크라프트지",
      "baseColor": "#E5D3B7",
      "roughness": 0.54,
      "fiberDensity": 0.62,
      "fiberLength": 0.55,
      "fiberAngle": 15,
      "grainSize": 0.95,
      "toothDepth": 0.56,
      "absorption": 0.55,
      "bleed": 0.22,
      "reflectance": 0.32,
      "contrast": 0.52,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 517,
      "recBrush": "PA-BR-04",
      "recBrushName": "색연필·파스텔·화이트잉크",
      "recField": "따뜻한 일러스트·엽서"
    },
    {
      "id": "pc_18",
      "col": "PA-PC-05",
      "name": "Natural Kraft",
      "ko": "자연색 크라프트지",
      "baseColor": "#D4BC96",
      "roughness": 0.68,
      "fiberDensity": 0.74,
      "fiberLength": 0.64,
      "fiberAngle": 20,
      "grainSize": 1.15,
      "toothDepth": 0.68,
      "absorption": 0.62,
      "bleed": 0.26,
      "reflectance": 0.26,
      "contrast": 0.64,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 518,
      "recBrush": "PA-BR-04",
      "recBrushName": "색연필·크레용·펜",
      "recField": "자연 감성 삽화·패키지"
    },
    {
      "id": "pc_19",
      "col": "PA-PC-05",
      "name": "Recycled Fiber",
      "ko": "재생 섬유지",
      "baseColor": "#E4DDD0",
      "roughness": 0.72,
      "fiberDensity": 0.88,
      "fiberLength": 0.72,
      "fiberAngle": 42,
      "grainSize": 1.2,
      "toothDepth": 0.7,
      "absorption": 0.66,
      "bleed": 0.3,
      "reflectance": 0.3,
      "contrast": 0.72,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 519,
      "recBrush": "PA-BR-07",
      "recBrushName": "파스텔·연필·잉크",
      "recField": "친환경 출판·에세이"
    },
    {
      "id": "pc_20",
      "col": "PA-PC-05",
      "name": "Vintage Parchment Style",
      "ko": "고문서풍 종이",
      "baseColor": "#EBDCC0",
      "roughness": 0.58,
      "fiberDensity": 0.56,
      "fiberLength": 0.48,
      "fiberAngle": 10,
      "grainSize": 1.35,
      "toothDepth": 0.54,
      "absorption": 0.58,
      "bleed": 0.28,
      "reflectance": 0.38,
      "contrast": 0.62,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 520,
      "recBrush": "PA-BR-11",
      "recBrushName": "캘리그래피·만년필",
      "recField": "성경 필사·고전 서예·지도"
    },
    {
      "id": "pc_21",
      "col": "PA-PC-06",
      "name": "Fine White Hanji",
      "ko": "고운 백색 한지",
      "baseColor": "#FAF7F0",
      "roughness": 0.38,
      "fiberDensity": 0.68,
      "fiberLength": 0.85,
      "fiberAngle": 28,
      "grainSize": 0.85,
      "toothDepth": 0.4,
      "absorption": 0.78,
      "bleed": 0.72,
      "reflectance": 0.56,
      "contrast": 0.44,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 621,
      "recBrush": "PA-BR-12",
      "recBrushName": "동양화 세필·중봉",
      "recField": "세밀 수묵·시화"
    },
    {
      "id": "pc_22",
      "col": "PA-PC-06",
      "name": "Natural Mulberry Hanji",
      "ko": "자연 닥섬유 한지",
      "baseColor": "#F3EBDA",
      "roughness": 0.58,
      "fiberDensity": 0.88,
      "fiberLength": 0.94,
      "fiberAngle": 35,
      "grainSize": 1.15,
      "toothDepth": 0.62,
      "absorption": 0.88,
      "bleed": 0.88,
      "reflectance": 0.42,
      "contrast": 0.66,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 622,
      "recBrush": "PA-BR-12",
      "recBrushName": "동양화 중봉·갈필",
      "recField": "수묵 산수·문인화"
    },
    {
      "id": "pc_23",
      "col": "PA-PC-06",
      "name": "Rough Handmade Hanji",
      "ko": "거친 수제 한지",
      "baseColor": "#ECE2CE",
      "roughness": 0.84,
      "fiberDensity": 0.96,
      "fiberLength": 0.98,
      "fiberAngle": 50,
      "grainSize": 1.55,
      "toothDepth": 0.86,
      "absorption": 0.94,
      "bleed": 0.94,
      "reflectance": 0.3,
      "contrast": 0.84,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 623,
      "recBrush": "PA-BR-12",
      "recBrushName": "동양화 갈필·목탄",
      "recField": "추상 수묵·표구 작품"
    },
    {
      "id": "pc_24",
      "col": "PA-PC-07",
      "name": "Transparent Artboard",
      "ko": "투명 아트보드",
      "baseColor": "transparent",
      "transparent": true,
      "virtualTextureId": "pc_10",
      "roughness": 0.5,
      "fiberDensity": 0.3,
      "fiberLength": 0.3,
      "fiberAngle": 0,
      "grainSize": 1,
      "toothDepth": 0.55,
      "absorption": 0.55,
      "bleed": 0.45,
      "reflectance": 0.5,
      "contrast": 0.4,
      "weaveDensity": 0,
      "weaveAngle": 0,
      "seed": 724,
      "recBrush": "PA-BR-13",
      "recBrushName": "모든 화구 (투명 출력)",
      "recField": "출판 삽화·스티커·자산"
    }
  ],
  "brushes": [
    {
      "id": "PA-BR-01",
      "name": "볼펜",
      "mode": "ballpoint",
      "defaults": {
        "size": 3,
        "opacity": 0.94,
        "pressureSens": 0.22,
        "spacing": 0.12,
        "texture": 0.15
      },
      "presets": [
        {
          "id": "bp-fine",
          "name": "세필",
          "params": {
            "size": 1.8
          }
        },
        {
          "id": "bp-std",
          "name": "표준",
          "params": {
            "size": 3.2
          }
        },
        {
          "id": "bp-bold",
          "name": "굵은 펜",
          "params": {
            "size": 5.5
          }
        }
      ]
    },
    {
      "id": "PA-BR-02",
      "name": "만년필",
      "mode": "fountain",
      "defaults": {
        "size": 4.5,
        "opacity": 0.95,
        "pressureSens": 0.82,
        "spacing": 0.08,
        "texture": 0.12
      },
      "presets": [
        {
          "id": "fp-ef",
          "name": "EF",
          "params": {
            "size": 2.5
          }
        },
        {
          "id": "fp-f",
          "name": "F",
          "params": {
            "size": 4.8
          }
        },
        {
          "id": "fp-b",
          "name": "B",
          "params": {
            "size": 9
          }
        }
      ]
    },
    {
      "id": "PA-BR-03",
      "name": "연필",
      "mode": "pencil",
      "defaults": {
        "size": 7,
        "opacity": 0.8,
        "pressureSens": 0.78,
        "spacing": 0.16,
        "texture": 0.85,
        "graphiteHardness": 0.5,
        "grain": 0.75
      },
      "presets": [
        {
          "id": "pn-2h",
          "name": "2H",
          "params": {
            "size": 3.5,
            "opacity": 0.5,
            "graphiteHardness": 0.85
          }
        },
        {
          "id": "pn-hb",
          "name": "HB",
          "params": {
            "size": 6.5,
            "opacity": 0.78,
            "graphiteHardness": 0.5
          }
        },
        {
          "id": "pn-6b",
          "name": "6B",
          "params": {
            "size": 13,
            "opacity": 0.92,
            "graphiteHardness": 0.18
          }
        }
      ]
    },
    {
      "id": "PA-BR-04",
      "name": "색연필",
      "mode": "colored_pencil",
      "defaults": {
        "size": 10,
        "opacity": 0.72,
        "pressureSens": 0.72,
        "spacing": 0.18,
        "texture": 0.86,
        "pigmentDensity": 0.68
      },
      "presets": [
        {
          "id": "cp-fine",
          "name": "정밀",
          "params": {
            "size": 5.5,
            "opacity": 0.8
          }
        },
        {
          "id": "cp-soft",
          "name": "부드러운 채색",
          "params": {
            "size": 14,
            "opacity": 0.58
          }
        },
        {
          "id": "cp-rough",
          "name": "거친 채색",
          "params": {
            "size": 18,
            "opacity": 0.76,
            "texture": 0.96
          }
        }
      ]
    },
    {
      "id": "PA-BR-05",
      "name": "목탄",
      "mode": "charcoal",
      "defaults": {
        "size": 22,
        "opacity": 0.88,
        "pressureSens": 0.85,
        "spacing": 0.15,
        "texture": 0.92,
        "powder": 0.8,
        "roughness": 0.86
      },
      "presets": [
        {
          "id": "ch-hard",
          "name": "경질",
          "params": {
            "size": 11,
            "opacity": 0.78
          }
        },
        {
          "id": "ch-soft",
          "name": "연질",
          "params": {
            "size": 24,
            "opacity": 0.92
          }
        },
        {
          "id": "ch-stick",
          "name": "목탄 스틱",
          "params": {
            "size": 38,
            "opacity": 0.84
          }
        }
      ]
    },
    {
      "id": "PA-BR-06",
      "name": "크레용",
      "mode": "crayon",
      "defaults": {
        "size": 18,
        "opacity": 0.94,
        "pressureSens": 0.55,
        "spacing": 0.16,
        "texture": 0.92
      },
      "presets": [
        {
          "id": "cr-fine",
          "name": "세밀",
          "params": {
            "size": 10
          }
        },
        {
          "id": "cr-std",
          "name": "표준",
          "params": {
            "size": 18
          }
        },
        {
          "id": "cr-rough",
          "name": "거친 왁스",
          "params": {
            "size": 28,
            "texture": 0.98
          }
        }
      ]
    },
    {
      "id": "PA-BR-07",
      "name": "파스텔",
      "mode": "pastel",
      "defaults": {
        "size": 26,
        "opacity": 0.76,
        "pressureSens": 0.65,
        "spacing": 0.14,
        "texture": 0.8
      },
      "presets": [
        {
          "id": "ps-hard",
          "name": "하드 파스텔",
          "params": {
            "size": 14,
            "opacity": 0.82
          }
        },
        {
          "id": "ps-soft",
          "name": "소프트 파스텔",
          "params": {
            "size": 30,
            "opacity": 0.66
          }
        },
        {
          "id": "ps-oil",
          "name": "오일 파스텔",
          "params": {
            "size": 22,
            "opacity": 0.94
          }
        }
      ]
    },
    {
      "id": "PA-BR-08",
      "name": "마커",
      "mode": "marker",
      "defaults": {
        "size": 18,
        "opacity": 0.58,
        "pressureSens": 0.25,
        "spacing": 0.08,
        "texture": 0.1,
        "tipStyle": "chisel"
      },
      "presets": [
        {
          "id": "mk-round",
          "name": "라운드",
          "params": {
            "size": 12,
            "tipStyle": "round"
          }
        },
        {
          "id": "mk-chisel",
          "name": "사각촉",
          "params": {
            "size": 22,
            "tipStyle": "chisel"
          }
        },
        {
          "id": "mk-brush",
          "name": "브러시촉",
          "params": {
            "size": 18,
            "pressureSens": 0.78,
            "tipStyle": "brush"
          }
        }
      ]
    },
    {
      "id": "PA-BR-09",
      "name": "형광펜",
      "mode": "highlighter",
      "defaults": {
        "size": 22,
        "opacity": 0.42,
        "pressureSens": 0.08,
        "spacing": 0.06,
        "texture": 0.04
      },
      "presets": [
        {
          "id": "hl-narrow",
          "name": "좁은 촉",
          "params": {
            "size": 12
          }
        },
        {
          "id": "hl-std",
          "name": "표준",
          "params": {
            "size": 22
          }
        },
        {
          "id": "hl-wide",
          "name": "넓은 촉",
          "params": {
            "size": 36
          }
        }
      ]
    },
    {
      "id": "PA-BR-10",
      "name": "브러시펜",
      "mode": "brushpen",
      "defaults": {
        "size": 14,
        "opacity": 0.96,
        "pressureSens": 0.95,
        "spacing": 0.08,
        "texture": 0.14
      },
      "presets": [
        {
          "id": "brp-fine",
          "name": "세필",
          "params": {
            "size": 7
          }
        },
        {
          "id": "brp-elastic",
          "name": "탄력 붓",
          "params": {
            "size": 14
          }
        },
        {
          "id": "brp-bold",
          "name": "굵은 붓",
          "params": {
            "size": 24
          }
        }
      ]
    },
    {
      "id": "PA-BR-11",
      "name": "캘리그래피 펜",
      "mode": "calligraphy",
      "defaults": {
        "size": 16,
        "opacity": 0.96,
        "pressureSens": 0.3,
        "spacing": 0.05,
        "texture": 0.08,
        "nibAngle": 45,
        "nibWidth": 16
      },
      "presets": [
        {
          "id": "cal-15",
          "name": "15도",
          "params": {
            "nibAngle": 15,
            "nibWidth": 14
          }
        },
        {
          "id": "cal-45",
          "name": "45도",
          "params": {
            "nibAngle": 45,
            "nibWidth": 18
          }
        },
        {
          "id": "cal-60",
          "name": "60도",
          "params": {
            "nibAngle": 60,
            "nibWidth": 20
          }
        }
      ]
    },
    {
      "id": "PA-BR-12",
      "name": "동양화 붓",
      "mode": "oriental",
      "defaults": {
        "size": 26,
        "opacity": 0.88,
        "pressureSens": 0.92,
        "spacing": 0.1,
        "texture": 0.72,
        "inkDensity": 0.82,
        "moisture": 0.58,
        "dryBrush": 0.42
      },
      "presets": [
        {
          "id": "or-fine",
          "name": "세필",
          "params": {
            "size": 9,
            "moisture": 0.3,
            "dryBrush": 0.15
          }
        },
        {
          "id": "or-mid",
          "name": "중봉",
          "params": {
            "size": 26,
            "moisture": 0.65,
            "dryBrush": 0.35
          }
        },
        {
          "id": "or-dry",
          "name": "갈필",
          "params": {
            "size": 34,
            "moisture": 0.14,
            "dryBrush": 0.9
          }
        }
      ]
    },
    {
      "id": "PA-BR-13",
      "name": "수채화 붓",
      "mode": "watercolor",
      "defaults": {
        "size": 30,
        "opacity": 0.56,
        "pressureSens": 0.76,
        "spacing": 0.14,
        "texture": 0.68,
        "waterAmount": 0.72,
        "pigmentLoad": 0.62,
        "bleedEdge": 0.76
      },
      "presets": [
        {
          "id": "wc-fine",
          "name": "세필",
          "params": {
            "size": 11,
            "opacity": 0.7,
            "waterAmount": 0.45
          }
        },
        {
          "id": "wc-wash",
          "name": "워시",
          "params": {
            "size": 40,
            "opacity": 0.52,
            "waterAmount": 0.86
          }
        },
        {
          "id": "wc-dry",
          "name": "드라이 브러시",
          "params": {
            "size": 26,
            "opacity": 0.68,
            "waterAmount": 0.14,
            "texture": 0.96
          }
        }
      ]
    },
    {
      "id": "PA-BR-14",
      "name": "유화 붓",
      "mode": "oil",
      "defaults": {
        "size": 28,
        "opacity": 0.96,
        "pressureSens": 0.68,
        "spacing": 0.1,
        "texture": 0.76,
        "impasto": 0.74,
        "bristle": 0.78
      },
      "presets": [
        {
          "id": "oil-flat",
          "name": "평붓",
          "params": {
            "size": 30,
            "impasto": 0.56
          }
        },
        {
          "id": "oil-round",
          "name": "둥근 붓",
          "params": {
            "size": 18,
            "impasto": 0.48
          }
        },
        {
          "id": "oil-impasto",
          "name": "임파스토풍",
          "params": {
            "size": 34,
            "impasto": 0.96
          }
        }
      ]
    },
    {
      "id": "PA-BR-15",
      "name": "아크릴 붓",
      "mode": "acrylic",
      "defaults": {
        "size": 24,
        "opacity": 0.95,
        "pressureSens": 0.62,
        "spacing": 0.1,
        "texture": 0.55,
        "acrylicOpaque": 0.94,
        "brushMark": 0.65
      },
      "presets": [
        {
          "id": "ac-flat",
          "name": "평붓",
          "params": {
            "size": 28,
            "texture": 0.42
          }
        },
        {
          "id": "ac-round",
          "name": "둥근 붓",
          "params": {
            "size": 16,
            "texture": 0.38
          }
        },
        {
          "id": "ac-dry",
          "name": "드라이 브러시",
          "params": {
            "size": 30,
            "texture": 0.95,
            "brushMark": 0.95
          }
        }
      ]
    }
  ]
};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBPaperCatalog=api;})(typeof globalThis!=='undefined'?globalThis:this);
