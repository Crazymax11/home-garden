# Flower Catalog Input Format

Передайте цветочную базу в JSON-файле как массив объектов. Кодировка: UTF-8.

## Required Fields

- `id`: stable lowercase identifier in kebab-case, unique across the catalog.
- `nameRu`: Russian display name shown to the user.
- `defaultWateringFrequencyDays`: recommended watering interval in whole days.
- `defaultWateringVolume`: Russian user-facing watering amount.

## Optional Fields

- `aliasesRu`: Russian alternative names.
- `roomHintsRu`: Russian room/place hints where this plant commonly lives.
- `careNotesRu`: Russian care notes shown as helper text.
- `warningNotesRu`: Russian warning notes, for example "не переливать".
- `defaultSoilDrynessTarget`: when soil should be watered —
  `keep_moist` (never fully dry), `top_dry` (top layer dry),
  `mostly_dry` (mostly dry through), or `bone_dry` (fully dry). Defaults to
  `top_dry` when omitted.
- `seasonalAdjustments`: optional watering hints by season.

## JSON Example

```json
[
  {
    "id": "fikus-benjamina",
    "nameRu": "Фикус Бенджамина",
    "aliasesRu": ["Фикус"],
    "defaultWateringFrequencyDays": 7,
    "defaultWateringVolume": "умеренно",
    "defaultSoilDrynessTarget": "top_dry",
    "roomHintsRu": ["гостиная", "кабинет"],
    "careNotesRu": "Поливать после подсыхания верхнего слоя почвы.",
    "warningNotesRu": "Не любит сквозняки и перелив.",
    "seasonalAdjustments": {
      "winter": "Поливать реже, примерно раз в 10-14 дней.",
      "summer": "Проверять почву чаще в жару."
    }
  },
  {
    "id": "monstera",
    "nameRu": "Монстера",
    "defaultWateringFrequencyDays": 7,
    "defaultWateringVolume": "обильно",
    "defaultSoilDrynessTarget": "top_dry",
    "roomHintsRu": ["гостиная"],
    "careNotesRu": "Любит рассеянный свет и умеренно влажную почву."
  }
]
```

## CSV Alternative

JSON предпочтительнее. Если удобнее таблицей, можно отдать CSV с колонками:

```csv
id,nameRu,defaultWateringFrequencyDays,defaultWateringVolume,aliasesRu,roomHintsRu,careNotesRu,warningNotesRu
fikus-benjamina,Фикус Бенджамина,7,умеренно,Фикус,гостиная;кабинет,Поливать после подсыхания верхнего слоя почвы.,Не любит перелив.
```

For multi-value CSV fields, separate values with semicolons.
