const fs = require('fs');
const path = require('path');

// Create public directory if it doesn't exist
const publicDir = path.join(__dirname, '..', 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Directories and files to copy
const itemsToCopy = [
  'build',
  'examples',
  'libs',
  'pointclouds',
  'resources'
];

// Special handling for annotation tool
const annotationToolSrc = path.join(__dirname, '..', 'src', 'viewer', 'annotation-tool.js');
const annotationToolDest = path.join(publicDir, 'libs', 'annotation-tool.js');

if (fs.existsSync(annotationToolSrc)) {
  const libsDir = path.join(publicDir, 'libs');
  if (!fs.existsSync(libsDir)) {
    fs.mkdirSync(libsDir, { recursive: true });
  }
  fs.copyFileSync(annotationToolSrc, annotationToolDest);
  console.log('Copied annotation-tool.js to public/libs/');
} else {
  console.log('Warning: src/viewer/annotation-tool.js not found');
}

// Function to copy directory recursively
function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Copy each item
for (const item of itemsToCopy) {
  let srcPath = path.join(__dirname, '..', item);
  
  // Check if item is in src/ (specifically for libs)
  if (item === 'libs' && !fs.existsSync(srcPath)) {
    srcPath = path.join(__dirname, '..', 'src', 'libs');
  }

  const destPath = path.join(publicDir, item);
  
  if (fs.existsSync(srcPath)) {
    if (fs.statSync(srcPath).isDirectory()) {
      copyDir(srcPath, destPath);
      console.log(`Copied directory: ${item}`);
    } else {
      fs.copyFileSync(srcPath, destPath);
      console.log(`Copied file: ${item}`);
    }
  } else {
    console.log(`Warning: ${item} does not exist, skipping...`);
  }
}

console.log('Build files copied to public directory successfully!');
