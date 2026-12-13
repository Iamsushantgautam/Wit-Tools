import { useMemo } from 'react';
import { getQrModules } from './qrMatrix';
import { buildScallopPath, getTemplateById } from './qrTemplates';

const fmt = (n) => Number(n.toFixed(3));

const buildRoundedRectPath = (x, y, w, h, [tl, tr, br, bl]) =>
    [
        `M${fmt(x + tl)} ${fmt(y)}`,
        `H${fmt(x + w - tr)}`,
        tr ? `A${fmt(tr)} ${fmt(tr)} 0 0 1 ${fmt(x + w)} ${fmt(y + tr)}` : `L${fmt(x + w)} ${fmt(y)}`,
        `V${fmt(y + h - br)}`,
        br ? `A${fmt(br)} ${fmt(br)} 0 0 1 ${fmt(x + w - br)} ${fmt(y + h)}` : `L${fmt(x + w)} ${fmt(y + h)}`,
        `H${fmt(x + bl)}`,
        bl ? `A${fmt(bl)} ${fmt(bl)} 0 0 1 ${fmt(x)} ${fmt(y + h - bl)}` : `L${fmt(x)} ${fmt(y + h)}`,
        `V${fmt(y + tl)}`,
        tl ? `A${fmt(tl)} ${fmt(tl)} 0 0 1 ${fmt(x + tl)} ${fmt(y)}` : `L${fmt(x)} ${fmt(y)}`,
        'Z'
    ].join('');

const isFinderZone = (row, col, size) =>
    (row < 7 && col < 7) ||
    (row < 7 && col >= size - 7) ||
    (row >= size - 7 && col < 7);

const buildDataModulesPath = (modules, margin, dotStyle, excavation) => {
    const size = modules.length;
    const ops = [];

    for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
            if (!modules[r][c] || isFinderZone(r, c, size)) continue;
            if (
                excavation &&
                r >= excavation.y &&
                r < excavation.y + excavation.h &&
                c >= excavation.x &&
                c < excavation.x + excavation.w
            ) {
                continue;
            }

            const x = c + margin;
            const y = r + margin;

            if (dotStyle === 'dots') {
                ops.push(`M${fmt(x + 0.5)} ${fmt(y + 0.08)}a0.42 0.42 0 1 0 0 0.84a0.42 0.42 0 1 0 0-0.84z`);
            } else if (dotStyle === 'rounded') {
                ops.push(buildRoundedRectPath(x + 0.06, y + 0.06, 0.88, 0.88, [0.28, 0.28, 0.28, 0.28]));
            } else if (dotStyle === 'diamond') {
                ops.push(`M${fmt(x + 0.5)} ${fmt(y + 0.04)}L${fmt(x + 0.96)} ${fmt(y + 0.5)}L${fmt(x + 0.5)} ${fmt(y + 0.96)}L${fmt(x + 0.04)} ${fmt(y + 0.5)}z`);
            } else if (dotStyle === 'bars') {
                const topSame =
                    r > 0 &&
                    modules[r - 1][c] &&
                    !isFinderZone(r - 1, c, size) &&
                    !(excavation && r - 1 >= excavation.y && r - 1 < excavation.y + excavation.h && c >= excavation.x && c < excavation.x + excavation.w);
                const botSame =
                    r < size - 1 &&
                    modules[r + 1][c] &&
                    !isFinderZone(r + 1, c, size) &&
                    !(excavation && r + 1 >= excavation.y && r + 1 < excavation.y + excavation.h && c >= excavation.x && c < excavation.x + excavation.w);
                const topR = topSame ? 0 : 0.38;
                const botR = botSame ? 0 : 0.38;
                const h = botSame ? 1.04 : 0.94;
                const y0 = topSame ? y : y + 0.03;
                ops.push(buildRoundedRectPath(x + 0.1, y0, 0.8, h, [topR, topR, botR, botR]));
            } else {
                ops.push(`M${x} ${y}h1v1H${x}z`);
            }
        }
    }

    return ops.join('');
};

const getCornerRadii = (cornerStyle, position, isOuter) => {
    const r = isOuter ? 1.65 : 0.85;
    const circleR = isOuter ? 3 : 1.5;

    if (cornerStyle === 'circle') return [circleR, circleR, circleR, circleR];
    if (cornerStyle === 'rounded') return [r, r, r, r];
    if (cornerStyle === 'leaf') {
        const leafR = isOuter ? 2.1 : 1.1;
        if (position === 'tl') return [leafR, leafR, 0, leafR];
        if (position === 'tr') return [leafR, leafR, leafR, 0];
        return [leafR, 0, leafR, leafR];
    }
    return [0, 0, 0, 0];
};

const PatternedQrSvg = ({
    value,
    x,
    y,
    size,
    level,
    fgColor,
    bgColor,
    cornerColor,
    dotStyle,
    cornerStyle,
    margin,
    logoSrc
}) => {
    const { totalCells, dataPath, finders, logoBox } = useMemo(() => {
        const modules = getQrModules(value, level);
        const modCount = modules.length;
        const cellsWithMargin = modCount + margin * 2;

        let excavation = null;
        let box = null;
        if (logoSrc && modCount > 0) {
            const logoModules = Math.max(5, Math.round(modCount * 0.22));
            const start = Math.floor((modCount - logoModules) / 2);
            excavation = { x: start, y: start, w: logoModules, h: logoModules };
            box = {
                x: start + margin + 0.25,
                y: start + margin + 0.25,
                size: logoModules - 0.5
            };
        }

        const pathStr = buildDataModulesPath(modules, margin, dotStyle, excavation);
        const positions = modCount
            ? [
                { key: 'tl', fx: margin, fy: margin },
                { key: 'tr', fx: margin + modCount - 7, fy: margin },
                { key: 'bl', fx: margin, fy: margin + modCount - 7 }
            ]
            : [];

        return { totalCells: cellsWithMargin, dataPath: pathStr, finders: positions, logoBox: box };
    }, [value, level, margin, dotStyle, logoSrc]);

    const eyeColor = cornerColor || fgColor;

    return (
        <svg
            x={x}
            y={y}
            width={size}
            height={size}
            viewBox={`0 0 ${totalCells} ${totalCells}`}
            shapeRendering={dotStyle === 'square' && cornerStyle === 'square' ? 'crispEdges' : 'geometricPrecision'}
        >
            <rect x="0" y="0" width={totalCells} height={totalCells} fill={bgColor} />
            <path d={dataPath} fill={fgColor} />

            {finders.map(({ key, fx, fy }) => (
                <g key={key}>
                    <path
                        d={buildRoundedRectPath(fx + 0.5, fy + 0.5, 6, 6, getCornerRadii(cornerStyle, key, true))}
                        fill="none"
                        stroke={fgColor}
                        strokeWidth="1"
                    />
                    <path
                        d={buildRoundedRectPath(fx + 2, fy + 2, 3, 3, getCornerRadii(cornerStyle, key, false))}
                        fill={eyeColor}
                    />
                </g>
            ))}

            {logoBox && logoSrc && (
                <image
                    href={logoSrc}
                    x={logoBox.x}
                    y={logoBox.y}
                    width={logoBox.size}
                    height={logoBox.size}
                    preserveAspectRatio="xMidYMid meet"
                />
            )}
        </svg>
    );
};

const QrDesignPreview = ({
    templateId = 'classic',
    value,
    fgColor,
    bgColor,
    cornerColor = '',
    frameColor = '',
    frameAccentColor = '',
    frameTextColor = '',
    dotStyle = 'square',
    cornerStyle = 'square',
    errorLevel = 'H',
    topText = '',
    bottomText = '',
    logoSrc = '',
    size = 264,
    uid = 'main',
    svgRef = null
}) => {
    const template = getTemplateById(templateId);
    const trimmedTop = topText.trim().slice(0, 24);
    const trimmedBottom = bottomText.trim().slice(0, 26);
    const resolvedFrameBg = frameColor || template.frameBg || fgColor;
    const resolvedFrameBgEnd = frameAccentColor || template.frameBgEnd || resolvedFrameBg;
    const resolvedAccentColor = frameAccentColor || template.accentColor || resolvedFrameBg;
    const resolvedTextColor = frameTextColor || template.textColor || '#ffffff';
    const resolvedCornerColor = cornerColor || fgColor;

    if (template.kind === 'classic') {
        const hasCta = Boolean(trimmedBottom);
        const qrSize = 240;
        const pad = 20;
        const ctaH = hasCta ? 38 : 0;
        const ctaGap = hasCta ? 12 : 0;
        const w = qrSize + pad * 2;
        const h = qrSize + pad * 2 + ctaGap + ctaH;

        return (
            <svg
                ref={svgRef}
                xmlns="http://www.w3.org/2000/svg"
                viewBox={`0 0 ${w} ${h}`}
                width={size}
                height={Math.round((size * h) / w)}
                className="qr-design-svg"
                role="img"
                aria-label="QR code preview"
            >
                <rect
                    x="0.75"
                    y="0.75"
                    width={w - 1.5}
                    height={h - 1.5}
                    rx="16"
                    fill={bgColor}
                    stroke="#d4d8e2"
                    strokeWidth="1.5"
                />
                <PatternedQrSvg
                    value={value}
                    x={pad}
                    y={pad}
                    size={qrSize}
                    level={errorLevel}
                    fgColor={fgColor}
                    bgColor={bgColor}
                    cornerColor={resolvedCornerColor}
                    dotStyle={dotStyle}
                    cornerStyle={cornerStyle}
                    margin={4}
                    logoSrc={logoSrc}
                />
                {hasCta && (
                    <>
                        <rect
                            x={pad}
                            y={pad + qrSize + ctaGap}
                            width={qrSize}
                            height={ctaH}
                            rx="10"
                            fill={fgColor}
                        />
                        <text
                            x={w / 2}
                            y={pad + qrSize + ctaGap + ctaH / 2 + 5}
                            textAnchor="middle"
                            fontFamily="Inter, -apple-system, BlinkMacSystemFont, sans-serif"
                            fontSize="14"
                            fontWeight="800"
                            letterSpacing="1.2"
                            fill={bgColor}
                        >
                            {trimmedBottom}
                        </text>
                    </>
                )}
            </svg>
        );
    }

    const isCircular =
        template.kind === 'scallop' ||
        template.kind === 'luxury-circle' ||
        template.kind === 'circle';

    if (isCircular) {
        const topArcId = `qr-top-arc-${uid}`;
        const botArcId = `qr-bot-arc-${uid}`;
        const qrSize = 176;
        const qrPos = (360 - qrSize) / 2;

        return (
            <svg
                ref={svgRef}
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 360 360"
                width={size}
                height={size}
                className="qr-design-svg"
                role="img"
                aria-label={`${template.name} QR code preview`}
            >
                <defs>
                    <path id={topArcId} d="M 38,180 A 142,142 0 1,1 322,180" />
                    <path id={botArcId} d="M 32,180 A 148,148 0 0,0 328,180" />
                </defs>

                {template.kind === 'scallop' ? (
                    <path d={buildScallopPath(180, 180, 176, 165, 24)} fill={resolvedFrameBg} />
                ) : (
                    <circle cx="180" cy="180" r="172" fill={resolvedFrameBg} />
                )}

                {template.kind === 'luxury-circle' && (
                    <>
                        <circle cx="180" cy="180" r="164" fill="none" stroke={resolvedAccentColor} strokeWidth="2.5" />
                        <circle cx="180" cy="180" r="134" fill="none" stroke={resolvedAccentColor} strokeWidth="2" />
                    </>
                )}

                {template.kind === 'scallop' && (
                    <circle cx="180" cy="180" r="134" fill="none" stroke={resolvedAccentColor} strokeWidth="1.5" />
                )}

                {template.kind === 'circle' && (
                    <circle
                        cx="180"
                        cy="180"
                        r="165"
                        fill="none"
                        stroke={resolvedAccentColor}
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                        opacity="0.7"
                    />
                )}

                <circle cx="180" cy="180" r="131" fill={bgColor} />

                <PatternedQrSvg
                    value={value}
                    x={qrPos}
                    y={qrPos}
                    size={qrSize}
                    level={errorLevel}
                    fgColor={fgColor}
                    bgColor={bgColor}
                    cornerColor={resolvedCornerColor}
                    dotStyle={dotStyle}
                    cornerStyle={cornerStyle}
                    margin={3}
                    logoSrc={logoSrc}
                />

                {trimmedTop && (
                    <text
                        fill={resolvedTextColor}
                        fontFamily="Inter, -apple-system, BlinkMacSystemFont, sans-serif"
                        fontSize="14.5"
                        fontWeight="800"
                        letterSpacing="2.4"
                    >
                        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
                            {trimmedTop}
                        </textPath>
                    </text>
                )}

                {trimmedBottom && (
                    <text
                        fill={resolvedTextColor}
                        fontFamily="Inter, -apple-system, BlinkMacSystemFont, sans-serif"
                        fontSize="13.5"
                        fontWeight="800"
                        letterSpacing="2"
                    >
                        <textPath href={`#${botArcId}`} startOffset="50%" textAnchor="middle">
                            {trimmedBottom}
                        </textPath>
                    </text>
                )}
            </svg>
        );
    }

    const gradId = `qr-frame-grad-${uid}`;
    const isGradient = template.kind === 'gradient-square';
    const qrSize = 240;
    const qrX = 60;
    const qrY = 60;

    return (
        <svg
            ref={svgRef}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 360 360"
            width={size}
            height={size}
            className="qr-design-svg"
            role="img"
            aria-label={`${template.name} QR code preview`}
        >
            {isGradient && (
                <defs>
                    <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor={resolvedFrameBg} />
                        <stop offset="100%" stopColor={resolvedFrameBgEnd} />
                    </linearGradient>
                </defs>
            )}

            <rect
                x="8"
                y="8"
                width="344"
                height="344"
                rx="28"
                fill={isGradient ? `url(#${gradId})` : resolvedFrameBg}
            />

            {template.id === 'realestate' && (
                <rect
                    x="15"
                    y="15"
                    width="330"
                    height="330"
                    rx="22"
                    fill="none"
                    stroke={resolvedAccentColor}
                    strokeWidth="2"
                    opacity="0.85"
                />
            )}

            <rect x="44" y="44" width="272" height="272" rx="20" fill={bgColor} />

            <PatternedQrSvg
                value={value}
                x={qrX}
                y={qrY}
                size={qrSize}
                level={errorLevel}
                fgColor={fgColor}
                bgColor={bgColor}
                cornerColor={resolvedCornerColor}
                dotStyle={dotStyle}
                cornerStyle={cornerStyle}
                margin={4}
                logoSrc={logoSrc}
            />

            {trimmedTop && (
                <text
                    x="180"
                    y="31"
                    textAnchor="middle"
                    fontFamily="Inter, -apple-system, BlinkMacSystemFont, sans-serif"
                    fontSize="12.5"
                    fontWeight="800"
                    letterSpacing="2"
                    fill={resolvedTextColor}
                >
                    {trimmedTop}
                </text>
            )}

            {trimmedBottom && (
                <text
                    x="180"
                    y="338"
                    textAnchor="middle"
                    fontFamily="Inter, -apple-system, BlinkMacSystemFont, sans-serif"
                    fontSize="12"
                    fontWeight="800"
                    letterSpacing="1.6"
                    fill={resolvedTextColor}
                >
                    {trimmedBottom}
                </text>
            )}
        </svg>
    );
};

export default QrDesignPreview;
