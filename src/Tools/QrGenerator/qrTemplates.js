export const QR_DOT_STYLES = [
    { id: 'square', name: 'Square' },
    { id: 'rounded', name: 'Rounded' },
    { id: 'dots', name: 'Dots' },
    { id: 'diamond', name: 'Diamond' },
    { id: 'bars', name: 'Connected' }
];

export const QR_CORNER_STYLES = [
    { id: 'square', name: 'Square' },
    { id: 'rounded', name: 'Rounded' },
    { id: 'circle', name: 'Circle' },
    { id: 'leaf', name: 'Leaf' }
];

export const QR_TEMPLATES = [
    {
        id: 'classic',
        name: 'Classic',
        kind: 'classic',
        fgColor: '#000000',
        bgColor: '#ffffff',
        cornerColor: '#000000',
        accentColor: '#000000',
        dotStyle: 'square',
        cornerStyle: 'square',
        topText: '',
        bottomText: 'SCAN ME'
    },
    {
        id: 'cafe',
        name: 'Café',
        kind: 'scallop',
        fgColor: '#4a2c16',
        bgColor: '#fffdf8',
        cornerColor: '#4a2c16',
        frameBg: '#5c3a21',
        accentColor: '#d6bfa9',
        textColor: '#fff7ed',
        dotStyle: 'dots',
        cornerStyle: 'circle',
        topText: 'COFFEE HOUSE',
        bottomText: 'SCAN FOR THE MENU'
    },
    {
        id: 'startup',
        name: 'Startup',
        kind: 'gradient-square',
        fgColor: '#0f172a',
        bgColor: '#ffffff',
        cornerColor: '#0f172a',
        frameBg: '#2563eb',
        frameBgEnd: '#7c3aed',
        accentColor: '#60a5fa',
        textColor: '#ffffff',
        dotStyle: 'rounded',
        cornerStyle: 'circle',
        topText: 'ACME LABS',
        bottomText: 'SCAN TO GET STARTED'
    },
    {
        id: 'realestate',
        name: 'Real estate',
        kind: 'frame-square',
        fgColor: '#111827',
        bgColor: '#ffffff',
        cornerColor: '#c2410c',
        frameBg: '#111827',
        accentColor: '#c2410c',
        textColor: '#f8fafc',
        dotStyle: 'square',
        cornerStyle: 'square',
        topText: 'FOR SALE',
        bottomText: 'SCAN FOR THE LISTING'
    },
    {
        id: 'luxury',
        name: 'Luxury brand',
        kind: 'luxury-circle',
        fgColor: '#141414',
        bgColor: '#ffffff',
        cornerColor: '#c59b43',
        frameBg: '#141414',
        accentColor: '#c59b43',
        textColor: '#e7c878',
        dotStyle: 'dots',
        cornerStyle: 'circle',
        topText: 'MAISON NOIR',
        bottomText: 'PRIVATE COLLECTION'
    },
    {
        id: 'yourname',
        name: 'Your name',
        kind: 'circle',
        fgColor: '#115e59',
        bgColor: '#ffffff',
        cornerColor: '#115e59',
        frameBg: '#115e59',
        accentColor: '#5eead4',
        textColor: '#f0fdfa',
        dotStyle: 'dots',
        cornerStyle: 'circle',
        topText: 'YOUR NAME',
        bottomText: 'SCAN TO CONNECT'
    },
    {
        id: 'restaurant',
        name: 'Restaurant',
        kind: 'frame-square',
        fgColor: '#14532d',
        bgColor: '#fafaf5',
        cornerColor: '#14532d',
        frameBg: '#14532d',
        accentColor: '#86efac',
        textColor: '#f0fdf4',
        dotStyle: 'rounded',
        cornerStyle: 'circle',
        topText: "TODAY'S SPECIAL",
        bottomText: 'SCAN FOR THE MENU'
    }
];

export const getTemplateById = (id) =>
    QR_TEMPLATES.find((tpl) => tpl.id === id) || QR_TEMPLATES[0];

export const buildScallopPath = (cx, cy, outerR, innerR, lobes = 24) => {
    const step = (Math.PI * 2) / lobes;
    let d = '';
    for (let i = 0; i < lobes; i += 1) {
        const a0 = i * step;
        const aMid = a0 + step / 2;
        const a1 = (i + 1) * step;
        const x0 = cx + Math.cos(a0) * innerR;
        const y0 = cy + Math.sin(a0) * innerR;
        const xCtrl = cx + Math.cos(aMid) * outerR;
        const yCtrl = cy + Math.sin(aMid) * outerR;
        const x1 = cx + Math.cos(a1) * innerR;
        const y1 = cy + Math.sin(a1) * innerR;
        d += i === 0 ? `M ${x0.toFixed(2)} ${y0.toFixed(2)} ` : '';
        d += `Q ${xCtrl.toFixed(2)} ${yCtrl.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)} `;
    }
    return `${d}Z`;
};
