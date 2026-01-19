# Custom Annotation Tool Integration Guide

## Overview
Yeh custom annotation tool Potree mein Text, Image, aur Video annotations add karne ke liye hai. Yeh backend API ke saath integrate hai.

## Features
- ✅ Text annotations
- ✅ Image annotations (upload)
- ✅ Video annotations (URL)
- ✅ Edit annotations
- ✅ Delete annotations
- ✅ Backend API integration
- ✅ Live hover coordinates
- ✅ Custom styling

## How to Use

### Step 1: Include the Script
Apne HTML file mein annotation tool script include karein:

```html
<!-- Potree scripts ke baad -->
<script src="../src/viewer/annotation-tool.js"></script>
```

### Step 2: Initialize the Tool
Viewer initialize karne ke baad:

```javascript
// Parameters:
// - viewer: Potree viewer instance
// - viewerId: Your viewer ID (string)
// - userCanEdit: true/false (can user edit annotations)

const viewerId = "1"; // Replace with your actual viewer ID
const userCanEdit = true; // Set based on user permissions

initAnnotationTool(viewer, viewerId, userCanEdit);
```

### Step 3: Load Existing Annotations (Optional)
Agar server se annotations load karne hain:

```javascript
loadAnnotationsFromServer();
```

### Step 4: Configure API Base URL (if needed)
Default API base URL: `/ThreeDViewers`

Change karne ke liye:
```javascript
annotationTool.apiBaseUrl = "/YourApiPath";
```

## API Endpoints Required

Tool ko yeh endpoints chahiye:

1. **GET** `/ThreeDViewers/GetAnnotations?viewerId={id}`
   - Returns: Array of annotation objects

2. **POST** `/ThreeDViewers/CreateAnnotation`
   - Body: FormData with Title, Type, Content, PositionX, PositionY, PositionZ, ThreeDViewerId
   - Returns: `{success: true, id: number, url?: string}`

3. **POST** `/ThreeDViewers/UpdateAnnotation`
   - Body: FormData with Id, Title, Type, Content, PositionX, PositionY, PositionZ
   - Returns: `{success: true, url?: string}`

4. **POST** `/ThreeDViewers/DeleteAnnotation`
   - Body: JSON `{annotationId: number}`
   - Returns: `{success: true}`

## Usage

1. **Annotation Mode ON**: Top-right corner mein "Annotation Mode" button click karein
2. **Add Annotation**: Point cloud par click karein
3. **Edit Annotation**: Annotation title ke saath edit button par click karein
4. **Delete Annotation**: Edit modal mein delete button use karein

## Dependencies

- jQuery (already included in Potree)
- Bootstrap 5 (optional, for modal - fallback available)
- Font Awesome (for icons)

## Example

See `custom_annotation_viewer.html` for complete example.
