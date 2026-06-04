# TaskBarHero EXP

Static GitHub Pages table for TaskBarHero stage EXP ranking.

## Publish

Enable GitHub Pages for this repository and publish from the root of the `main` branch.

## Data

`data/stages.json` is generated from the game's Unity TextAssets:

- `StageInfoData`
- `StageLevelInfoData`
- `MonsterInfoData`

The page calculates adjusted EXP in the browser:

```text
adjustedExp = totalExp * ExpRate(playerLevel, stageLevel)
```

Rune, equipment, save, and account bonuses are not included.
