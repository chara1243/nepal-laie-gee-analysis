// ============================================================
// LAIe (Leaf Area Index, effective) - Nepal district analysis
// ============================================================

// ---------- 1. PARAMETERS ----------
var trait = 'laie';
var resolution = '100m';      // '20m' for maps/small areas, '100m' for national stats
var year = 2024;
var baseYear = 2019;          // for change analysis
var nameField = 'DISTRICT';   // CHECK: print(nep.first()) and adjust to your attribute name

var scalingFactors = { 'fapar': 10000, 'fcover': 10000, 'laie': 1000 };
var nep = .....
var nepalGeom = nep.geometry();

print('Check attribute names:', nep.first());

// ---------- 2. LOAD FUNCTION ----------
var collectionPath = 'projects/ee-speckerfelix/assets/open-earth/' +
                     trait + '_predictions-mlp_' + resolution + '_v03';

function getYear(y) {
  var raw = ee.ImageCollection(collectionPath)
    .filterDate(y + '-01-01', (y + 1) + '-01-01')   // end date is exclusive
    .mosaic();
  var mean = raw.select(trait + '_mean').divide(scalingFactors[trait]).rename('LAIe');
  var sd   = raw.select(trait + '_stdDev').divide(scalingFactors[trait]).rename('LAIe_sd');
  var cnt  = raw.select(trait + '_count').rename('count');
  return mean.addBands(sd).addBands(cnt)
             .updateMask(cnt.gt(0))
             .clip(nepalGeom)
             .set('year', y);
}

var img     = getYear(year);
var imgBase = getYear(baseYear);
var laie    = img.select('LAIe');

// ---------- 3. MAP ----------
Map.centerObject(nep, 7);
Map.setOptions('HYBRID');

var laiePalette = ['#f7fcb9', '#addd8e', '#31a354', '#006837'];
Map.addLayer(laie, {min: 0, max: 5, palette: laiePalette}, 'LAIe ' + year);
Map.addLayer(img.select('LAIe_sd'), {min: 0, max: 1, palette: ['white', 'orange', 'red']},
             'LAIe uncertainty (SD) ' + year, false);

// District boundaries
var outline = ee.Image().byte().paint({featureCollection: nep, color: 1, width: 1});
Map.addLayer(outline, {palette: 'black'}, 'District boundaries');

// ---------- 4. LEGEND + TITLE ----------
var legend = ui.Panel({style: {position: 'bottom-left', padding: '8px 15px'}});
legend.add(ui.Label('LAIe (m² m⁻²) ' + year,
  {fontWeight: 'bold', fontSize: '14px', margin: '0 0 6px 0'}));
var gradient = ui.Thumbnail({
  image: ee.Image.pixelLonLat().select(0),
  params: {bbox: [0, 0, 1, 0.1], dimensions: '200x15', format: 'png',
           min: 0, max: 1, palette: laiePalette},
  style: {stretch: 'horizontal', margin: '0 0 2px 0'}
});
legend.add(gradient);
legend.add(ui.Panel([
  ui.Label('0', {margin: '0 90px 0 0'}),
  ui.Label('2.5', {margin: '0 80px 0 0'}),
  ui.Label('5+')
], ui.Panel.Layout.flow('horizontal')));
Map.add(legend);

Map.add(ui.Label('Leaf Area Index (effective) - Nepal, ' + year,
  {position: 'top-center', fontWeight: 'bold', fontSize: '18px'}));

// ---------- 5. NATIONAL SUMMARY ----------
var natStats = laie.reduceRegion({
  reducer: ee.Reducer.mean()
    .combine(ee.Reducer.median(), '', true)
    .combine(ee.Reducer.stdDev(), '', true)
    .combine(ee.Reducer.percentile([5, 95]), '', true),
  geometry: nepalGeom,
  scale: 100,
  maxPixels: 1e13,
  bestEffort: true,
  tileScale: 8
});
print('National LAIe statistics ' + year, natStats);

print(ui.Chart.image.histogram({
  image: laie, region: nepalGeom, scale: 500, maxPixels: 1e13, maxBuckets: 50
}).setOptions({
  title: 'LAIe distribution, Nepal ' + year,
  hAxis: {title: 'LAIe (m² m⁻²)'}, vAxis: {title: 'Pixel count'},
  colors: ['#31a354']
}));

// ---------- 6. DISTRICT ZONAL STATISTICS ----------
var districtStats = laie.reduceRegions({
  collection: nep,
  reducer: ee.Reducer.mean()
    .combine(ee.Reducer.median(), '', true)
    .combine(ee.Reducer.stdDev(), '', true)
    .combine(ee.Reducer.minMax(), '', true),
  scale: 100,
  tileScale: 16
});

var ranked = districtStats.sort('mean', false);
print('Top 10 districts by mean LAIe', ranked.limit(10, 'mean', false));
print('Bottom 10 districts by mean LAIe', districtStats.sort('mean').limit(10));

print(ui.Chart.feature.byFeature(ranked.limit(20), nameField, 'mean')
  .setChartType('ColumnChart')
  .setOptions({
    title: 'Top 20 districts by mean LAIe, ' + year,
    legend: {position: 'none'}, colors: ['#006837'],
    hAxis: {slantedText: true}, vAxis: {title: 'Mean LAIe'}
  }));

// Choropleth of district means
var distMeanImg = ee.Image().float().paint(districtStats, 'mean');
Map.addLayer(distMeanImg, {min: 0, max: 4, palette: laiePalette}, 'District mean LAIe', false);

// ---------- 7. TEMPORAL TREND (2019-2024) ----------
var years = ee.List.sequence(2019, 2024);
var yearlyFC = ee.FeatureCollection(years.map(function(y) {
  y = ee.Number(y).toInt();
  var im = getYear(y.getInfo ? y : y);   // client-side below if this errors
  return ee.Feature(null, {year: y});
}));
// Client-side loop is simpler and safer:
var trendFeatures = [];
for (var y = 2019; y <= 2024; y++) {
  var m = getYear(y).select('LAIe').reduceRegion({
    reducer: ee.Reducer.mean(), geometry: nepalGeom,
    scale: 500, maxPixels: 1e13, bestEffort: true, tileScale: 8
  }).get('LAIe');
  trendFeatures.push(ee.Feature(null, {year: String(y), LAIe: m}));
}
print(ui.Chart.feature.byFeature(ee.FeatureCollection(trendFeatures), 'year', 'LAIe')
  .setChartType('LineChart')
  .setOptions({
    title: 'Mean LAIe of Nepal, 2019-2024',
    pointSize: 5, colors: ['#006837'], legend: {position: 'none'},
    hAxis: {title: 'Year'}, vAxis: {title: 'Mean LAIe'}
  }));

// ---------- 8. CHANGE DETECTION ----------
var diff = img.select('LAIe').subtract(imgBase.select('LAIe')).rename('dLAIe');
Map.addLayer(diff, {min: -1.5, max: 1.5,
  palette: ['#8c510a', '#d8b365', '#f5f5f5', '#5ab4ac', '#01665e']},
  'LAIe change ' + baseYear + '-' + year, false);

var diffDistrict = diff.reduceRegions({
  collection: nep, reducer: ee.Reducer.mean(), scale: 100, tileScale: 16
});
print('Districts with largest greening', diffDistrict.sort('mean', false).limit(10));
print('Districts with largest decline', diffDistrict.sort('mean').limit(10));

// ---------- 9. ELEVATION-ZONE ANALYSIS (Terai / Hills / Mountains) ----------
var dem = ee.Image('USGS/SRTMGL1_003').clip(nepalGeom);
var zones = ee.Image(0)
  .where(dem.lt(500), 1)                    // Terai
  .where(dem.gte(500).and(dem.lt(3000)), 2) // Hills
  .where(dem.gte(3000), 3)                  // High mountains
  .updateMask(laie.mask()).rename('zone');

var zoneStats = laie.addBands(zones).reduceRegion({
  reducer: ee.Reducer.mean().group({groupField: 1, groupName: 'zone'}),
  geometry: nepalGeom, scale: 200, maxPixels: 1e13, bestEffort: true, tileScale: 8
});
print('Mean LAIe by zone (1 = Terai, 2 = Hills, 3 = Mountains)', zoneStats);

// ---------- 10. EXPORTS ----------
Export.table.toDrive({
  collection: districtStats, description: 'Nepal_LAIe_district_stats_' + year,
  fileFormat: 'CSV'
});
Export.image.toDrive({
  image: laie.toFloat(), description: 'Nepal_LAIe_' + year + '_' + resolution,
  region: nepalGeom, scale: resolution === '20m' ? 20 : 100,
  crs: 'EPSG:32645', maxPixels: 1e13
});


/**
 * LAIe (Leaf Area Index, effective) analysis for Nepal
 * Author:  Charan Bhattarai (GitHub: chara1243)
 * Year:    2026
 * License: MIT
 * Repo:    https://github.com/chara1243/nepal-laie-gee-analysis
 *
 * Data: Open-Earth LAIe predictions (MLP, v03)
 *       projects/ee-speckerfelix/assets/open-earth/
 */
