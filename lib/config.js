export const componentIds = {
  Today: 'Today',
  Weather: 'Weather',
  News: 'News',
  Word: 'Word',
  Art: 'Art',
  Mini: 'Mini',
};

// `dimensions` describe the rendered page. Portrait configs are rotated 90
// degrees on the way out, so the device receives landscape pixel data.
//
// `bitDepth` is 1 for the GDEW075T7 black/white panel, which is all it can
// display - the firmware thresholds 24-bit input to the same bits anyway, so
// sending 1-bit is 24x less data for an identical picture. The 7-colour `art`
// config stays at 24-bit.
const deviceConfigurations = {
  one: {
    components: [componentIds.Today, componentIds.Weather, componentIds.News],
    orientation: 'portrait',
    dimensions: {
      width: 480,
      height: 800,
    },
    dithering: false,
    bitDepth: 1,
  },
  mini: {
    components: [componentIds.Mini],
    orientation: 'landscape',
    dimensions: {
      width: 250,
      height: 122,
    },
    padding: '6px',
    battery: false,
    cacheSeconds: 60,
    dithering: {
      dithKern: 'FloydSteinberg',
      minHueCols: 4096,
      colors: 2,
      boxSize: [200, 200],
      palette: [
        [0, 0, 0],
        [255, 255, 255],
      ],
    },
    bitDepth: 1,
  },
  artbw: {
    components: [componentIds.Art],
    orientation: 'portrait',
    dimensions: {
      width: 480,
      height: 800,
    },
    dithering: {
      dithKern: 'FloydSteinberg',
      minHueCols: 4096,
      colors: 2,
      boxSize: [200, 200],
      palette: [
        [0, 0, 0],
        [255, 255, 255],
      ],
    },
    // Already dithered to pure black and white, so 1-bit is lossless.
    bitDepth: 1,
  },
  art: {
    components: [componentIds.Art],
    orientation: 'landscape',
    dimensions: {
      width: 598,
      height: 446,
    },
    dithering: {
      dithKern: 'FloydSteinberg',
      minHueCols: 4096,
      colors: 7,
      boxSize: [200, 200],
      palette: [
        [0, 0, 0],
        [255, 255, 255],
        [0, 128, 0],
        [0, 0, 255],
        [255, 0, 0],
        [255, 255, 0],
        [255, 170, 0],
      ],
    },
    bitDepth: 24, // 7-colour panel
  },
  word: {
    components: [componentIds.Word],
    orientation: 'portrait',
    dimensions: {
      width: 480,
      height: 800,
    },
    dithering: false,
    bitDepth: 1,
  },
};

export const getConfig = id => deviceConfigurations[id] || null;
