# Point Clouds Organization Guide

## Folder Structure

आपके point cloud files को निम्नलिखित structure में organize करें:

```
pointclouds/
├── dam_face_copc/
│   └── dam_face_copc.copc.laz
├── dam_face_fill_copc/
│   └── dam_face_fill_copc.copc.laz
├── mobile_lidar/
│   ├── cloud.js
│   └── data/
│       └── (point cloud data files)
├── copc/
│   └── copc.copc.laz
└── usgs_lidar_small_area_copc/
    └── usgs_lidar_small_area_copc.copc.laz
```

## File Formats

### COPC Format (.copc.laz)
- **Dam Face COPC**: `pointclouds/dam_face_copc/dam_face_copc.copc.laz`
- **Dam Face Fill COPC**: `pointclouds/dam_face_fill_copc/dam_face_fill_copc.copc.laz`
- **COPC**: `pointclouds/copc/copc.copc.laz`
- **USGS Lidar Small Area COPC**: `pointclouds/usgs_lidar_small_area_copc/usgs_lidar_small_area_copc.copc.laz`

### Potree Format (cloud.js)
- **Mobile Lidar**: `pointclouds/mobile_lidar/cloud.js` (with data folder)

## How to Use

1. अपने point cloud files को उपरोक्त folders में copy करें
2. File names को exact match करें (case-sensitive)
3. Viewer open करें: `examples/multi_pointcloud_viewer.html` या `examples/enhanced_viewer.html`
4. सभी point clouds automatically load होंगे

## Notes

- COPC files (.copc.laz) को directly load किया जा सकता है
- Potree format files को `cloud.js` file के साथ `data/` folder चाहिए
- सभी point clouds elevation-based coloring के साथ display होंगे
