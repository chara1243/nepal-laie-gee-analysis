# Nepal LAIe GEE Analysis

Google Earth Engine (GEE) workflow for mapping and analysing **effective Leaf Area Index (LAIe)** across Nepal, with district-level statistics, temporal trends, change detection and elevation-zone summaries.

![Google Earth Engine](https://shields.io)
![Remote Sensing](https://shields.io)
![GIS](https://shields.io)
![Region](https://shields.io)

**Author:** Charan Bhattarai ([@chara1243](https://github.com/chara1243)), 2026

## Features

- Annual LAIe mosaic (2019 to 2025) clipped to Nepal
- Map with legend, title and district boundaries
- National statistics and histogram
- District zonal statistics (mean, median, SD, min, max) with top and bottom rankings
- Temporal trend (2019 to 2024)
- Change detection (base year vs. target year)
- Terai / Hills / Mountains zonal summary (SRTM elevation)
- CSV and GeoTIFF export to Google Drive

## Data

| Dataset | Source |
|---|---|
| LAIe predictions (MLP, v03) | `projects/ee-speckerfelix/assets/open-earth/laie_predictions-mlp_{20m,100m}_v03` |
| Nepal districts | User-supplied GEE asset (`Nepaldistrict`) |
| Elevation | `USGS/SRTMGL1_003` |

Scaling factors: LAIe = 1000, FAPAR = 10000, FCover = 10000.

## Usage

1. Open the [GEE Code Editor](https://code.earthengine.google.com/).
2. Upload your Nepal district boundary as an asset and update the asset path in the script.
3. Copy `scripts/laie_nepal_analysis.js` into a new script.
4. Set parameters at the top:
   ```javascript
   var trait = 'laie';        // 'laie' | 'fapar' | 'fcover'
   var resolution = '100m';   // '20m' | '100m'
   var year = 2024;           // 2019 to 2025
   var baseYear = 2019;
   var nameField = 'DISTRICT'; // match your attribute table
   ```
5. Run, then start the exports in the **Tasks** tab.

> Use 100 m for national statistics. 20 m over all of Nepal can exceed GEE memory and timeout limits.

## Repository structure

```
nepal-laie-gee-analysis/
├── scripts/
│   └── laie_nepal_analysis.js
├── docs/
├── outputs/
├── CITATION.cff
├── LICENSE
├── README.md
└── .gitignore
```

## Limitations

- LAIe is *effective* LAI and can differ from true LAI in clumped canopies.
- Uncertainty is higher in high mountains, snow and cloud-affected areas; consult the `_stdDev` band.
- Results depend on the district boundary dataset used.

## Citation

If you use this code, please cite:

> Bhattarai, C. (2026). *Nepal LAIe GEE Analysis: Google Earth Engine workflow for Leaf Area Index mapping and district-level analysis of Nepal* (v1.0.0). GitHub. https://github.com/chara1243/nepal-laie-gee-analysis

BibTeX:
```bibtex
@software{bhattarai2026laie,
  author  = {Bhattarai, Charan},
  title   = {Nepal LAIe GEE Analysis},
  year    = {2026},
  version = {1.0.0},
  url     = {https://github.com/chara1243/nepal-laie-gee-analysis}
}
```

Please also cite the underlying Open-Earth LAIe dataset and its original publication (add the reference here once confirmed from the dataset's documentation).

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Charan Bhattarai.

## Contact

GitHub: [@chara1243](https://github.com/chara1243)
