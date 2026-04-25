import { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas, FabricImage, FabricObject, ActiveSelection, Textbox, Text, Group, Control, controlsUtils, loadSVGFromURL, loadSVGFromString, util, Point, PencilBrush } from 'fabric';

const customRotateControl = new Control({
  x: 0,
  y: 0.5,
  cursorStyle: 'crosshair',
  actionHandler: controlsUtils.rotationWithSnapping,
  offsetY: 30, // Positioned 30px below bottom edge
  withConnection: false,
  actionName: 'rotate',
  render: function (ctx: CanvasRenderingContext2D, left: number, top: number, styleOverride: any, fabricObject: any) {
    const size = 28;
    ctx.save();
    ctx.translate(left, top);

    // Background circle
    ctx.beginPath();
    ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    // Box shadow
    ctx.shadowColor = 'rgba(0,0,0,0.15)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fill();

    // Rotate Icon (↻)
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillText('↻', 0, 1);

    ctx.restore();
  }
});


import { presetElements, elementCategories, type PresetElement } from './data/presetElements';
import { featuredWorks, type FeaturedWork } from './data/featuredWorks';
import { v4 as uuidv4 } from 'uuid';

// Metal color presets for the canvas background / preview
const metalColors = [
  { id: 'matte-black', name: '哑光黑', color: '#1a1a1a', gradient: 'linear-gradient(135deg, #2a2a2a, #1a1a1a)' },
  { id: 'white-cutout', name: '白色 (镂空)', color: '#ffffff', gradient: 'linear-gradient(135deg, #ffffff, #f0f0f0)' },
  { id: 'brushed-steel', name: '拉丝钢', color: '#8a8a8a', gradient: 'linear-gradient(135deg, #a0a0a0, #707070)' },
  { id: 'copper', name: '紫铜', color: '#b87333', gradient: 'linear-gradient(135deg, #d4956a, #8a5a2a)' },
  { id: 'gold', name: '金色', color: '#c9a84c', gradient: 'linear-gradient(135deg, #e0c878, #9a7a30)' },
  { id: 'rust', name: '铁锈', color: '#8b4513', gradient: 'linear-gradient(135deg, #a0582a, #6b3010)' },
];

interface CanvasElement {
  id: string;
  name: string;
  category?: string;
  fabricObj: FabricObject;
  thumbnailUrl?: string;
}

const generateThumbnail = (obj: FabricObject): string => {
  try {
    if (!obj) return '';
    const maxDim = Math.max((obj.width || 1) * (obj.scaleX || 1), (obj.height || 1) * (obj.scaleY || 1));
    const multiplier = maxDim > 0 ? Math.min(1, 64 / maxDim) : 1;
    return obj.toDataURL({ format: 'png', multiplier });
  } catch (e) {
    return '';
  }
};

interface SavedDesign {
  id: string;
  name: string;
  createdAt: number;
  data: any;
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<Canvas | null>(null);
  const [activeTab, setActiveTab] = useState<'preset' | 'ai' | 'text' | 'brush'>('preset');

  // Brush state
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushColor, setBrushColor] = useState('#1a1a1a');
  const [brushSize, setBrushSize] = useState(6);
  const [brushOpacity, setBrushOpacity] = useState(1.0);
  const brushStrokeCount = useRef(0);
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedElement, setSelectedElement] = useState<CanvasElement | null>(null);
  const [canvasElements, setCanvasElements] = useState<CanvasElement[]>([]);
  const [zoom, setZoom] = useState(100);
  const [metalColor, setMetalColor] = useState(metalColors[0]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [favorites, setFavorites] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [lastAutoSave, setLastAutoSave] = useState<string>('');
  const autoSaveTimerRef = useRef<any>(null);
  const [isHandMode, setIsHandMode] = useState(false);
  const isHandModeRef = useRef(false);

  const exportProps = [
    '_customId', '_customName', '_customColorId', '_presetId',
    '_sourceType', '_isArcText', '_arcText', '_arcRadius',
    '_arcSpacing', '_arcStartAngle', '_arcPosition',
    '_arcFontSize', '_arcFontFamily', '_arcFontBold', '_arcFontItalic'
  ];


  // Update the color of the currently selected element
  const updateElementColor = async (mc: typeof metalColors[0]) => {
    if (!selectedElement) return;
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const obj = selectedElement.fabricObj as any;

    if (obj._isArcText) {
      // For arc text, update metadata and refresh SVG
      refreshArcTextObject(obj, { color: mc.color });
      obj._customColorId = mc.id;
    } else if (obj._sourceType === 'svg' && obj._presetId) {
      const { presetElements } = await import('./data/presetElements');
      const preset = presetElements.find((p: PresetElement) => p.id === obj._presetId);
      if (preset && preset.svg) {
        let processedSvg = preset.svg.replace(/currentColor/g, mc.color);
        if (!processedSvg.match(/<svg[^>]*\swidth=/)) {
          processedSvg = processedSvg.replace('<svg ', '<svg width="200" height="200" ');
        }
        const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(processedSvg);

        await (obj as FabricImage).setSrc(dataUrl, { crossOrigin: 'anonymous' });

        obj._customColorId = mc.id;
      }
    } else if (obj._isText) {
      obj.set('fill', mc.color);
      obj._customColorId = mc.id;
    }

    canvas.renderAll();
  };

  // Dialog State
  const confirmRef = useRef<((value: boolean) => void) | null>(null);
  const promptRef = useRef<((value: string | null) => void) | null>(null);
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    type: 'confirm' | 'prompt';
    title: string;
    message: string;
    inputValue?: string;
  } | null>(null);

  const showConfirm = (message: string, title: string = '确认'): Promise<boolean> => {
    return new Promise((resolve) => {
      confirmRef.current = resolve;
      setDialogState({ isOpen: true, type: 'confirm', title, message });
    });
  };

  const showPrompt = (message: string, defaultValue: string = '', title: string = '输入'): Promise<string | null> => {
    return new Promise((resolve) => {
      promptRef.current = resolve;
      setDialogState({ isOpen: true, type: 'prompt', title, message, inputValue: defaultValue });
    });
  };

  const handleDialogClose = () => {
    if (dialogState?.type === 'confirm') {
      confirmRef.current?.(false);
    } else if (dialogState?.type === 'prompt') {
      promptRef.current?.(null);
    }
    setDialogState(null);
  };

  const handleDialogConfirm = () => {
    if (dialogState?.type === 'confirm') {
      confirmRef.current?.(true);
    } else if (dialogState?.type === 'prompt') {
      promptRef.current?.(dialogState.inputValue || null);
    }
    setDialogState(null);
  };

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResults, setAiResults] = useState<string[]>([]);
  const [showExport, setShowExport] = useState(false);
  const [showSaveList, setShowSaveList] = useState(false);
  const [galleryTab, setGalleryTab] = useState<'featured' | 'local'>('featured');
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Load saved designs from local storage on mount
  useEffect(() => {
    const loaded = localStorage.getItem('metalforge-designs');
    if (loaded) {
      try {
        setSavedDesigns(JSON.parse(loaded));
      } catch (e) {
        console.error('Failed to load saved designs', e);
      }
    }

    const favs = localStorage.getItem('metalforge-favorites');
    if (favs) {
      try {
        setFavorites(JSON.parse(favs));
      } catch (e) {
        console.error('Failed to load favorites', e);
      }
    }
  }, []);
  const [hasElements, setHasElements] = useState(false);
  const [isMultiSelection, setIsMultiSelection] = useState(false);
  const [isGroupSelection, setIsGroupSelection] = useState(false);
  const [clipElementId, setClipElementId] = useState<string | null>(null);
  const clipPathRef = useRef<FabricObject | null>(null);

  // Properties state
  const [propX, setPropX] = useState(0);
  const [propY, setPropY] = useState(0);
  const [propW, setPropW] = useState(0);
  const [propH, setPropH] = useState(0);
  const [propAngle, setPropAngle] = useState(0);

  // Text state
  const [textInput, setTextInput] = useState('自定义文字');
  const [textFontSize, setTextFontSize] = useState(32);
  const [textFontFamily, setTextFontFamily] = useState('Arial');
  const [textBold, setTextBold] = useState(false);
  const [textItalic, setTextItalic] = useState(false);

  // Arc text state
  const [arcMode, setArcMode] = useState(false);
  const [arcRadius, setArcRadius] = useState(80);
  const [arcStartAngle, setArcStartAngle] = useState(-90);
  const [arcPosition, setArcPosition] = useState<'top' | 'bottom'>('top');
  const [arcSpacing, setArcSpacing] = useState(1.0);


  const containerRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2500);
  }, []);

  const serializeCanvas = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return null;
    const data = canvas.toJSON(exportProps);
    if (clipPathRef.current) {
      data._clipElementId = (clipPathRef.current as any)._customId || (clipPathRef.current as any)._id;
    }
    return {
      canvasData: data,
      metalColorId: metalColor.id,
      timestamp: Date.now()
    };
  }, [metalColor.id, exportProps]);

  const restoreState = useCallback(async (state: any) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    try {
      const rawData = state.canvasData || state.data || state;
      await canvas.loadFromJSON(rawData);

      const mc = metalColors.find(c => c.id === state.metalColorId) || metalColor;
      setMetalColor(mc);

      const newElements: CanvasElement[] = [];
      let clipTarget: FabricObject | null = null;
      let clipTargetId: string | null = rawData?._clipElementId;

      // Re-hydrate objects (fetch SVGs for presets, setup arc text)
      const objects = canvas.getObjects();
      for (const obj of objects) {
        const anyObj = obj as any;

        // Re-hydrate SVG presets
        if (anyObj._sourceType === 'svg' && anyObj._presetId) {
          const preset = presetElements.find(p => p.id === anyObj._presetId);
          if (preset && preset.svg) {
            const color = metalColors.find(c => c.id === anyObj._customColorId)?.color || mc.color;
            let processedSvg = preset.svg.replace(/currentColor/g, color);
            if (!processedSvg.match(/<svg[^>]*\swidth=/)) {
              processedSvg = processedSvg.replace('<svg ', '<svg width="200" height="200" ');
            }
            const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(processedSvg);
            if ((obj as any).setSrc) {
              await (obj as any).setSrc(dataUrl, { crossOrigin: 'anonymous' });
              // Ensure dimensions are set if missing from JSON
              if (!obj.width || obj.width === 1) obj.set({ width: 200, height: 200 });
            }
          }
        }

        const id = anyObj._customId || uuidv4();
        if (!anyObj._customId) anyObj._customId = id;
        const name = anyObj._customName || '图层';
        newElements.push({ id, name, fabricObj: obj });
        if (id === clipTargetId) clipTarget = obj;

        // Refresh coordinates to ensure selectability
        obj.setCoords();
      }

      if (clipTargetId && clipTarget) {
        canvas.getObjects().forEach(obj => {
          if (obj !== clipTarget && obj.clipPath) obj.clipPath = clipTarget;
        });
      }

      setCanvasElements(newElements);
      setHasElements(newElements.length > 0);
      if (clipTarget) {
        clipPathRef.current = clipTarget;
        setClipElementId(clipTargetId as string);
      }
      canvas.renderAll();
      return true;
    } catch (err) {
      console.error('State restoration failed:', err);
      return false;
    }
  }, [metalColor]);

  const performAutoSave = useCallback(() => {
    const state = serializeCanvas();
    const canvas = fabricCanvasRef.current;
    if (!state || !canvas || canvas.getObjects().length === 0) return;
    localStorage.setItem('metalforge-autosave', JSON.stringify(state));
    setLastAutoSave(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    console.log('Auto-saved at', new Date().toLocaleTimeString());
  }, [serializeCanvas]);

  const debouncedAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(performAutoSave, 2000);
  }, [performAutoSave]);

  // Initialize Fabric.js canvas
  useEffect(() => {
    if (!canvasRef.current || fabricCanvasRef.current) return;

    const container = containerRef.current;
    if (!container) return;

    const canvas = new Canvas(canvasRef.current, {
      width: container.clientWidth,
      height: container.clientHeight,
      backgroundColor: 'transparent',
      selection: true,
      preserveObjectStacking: true,
    });

    fabricCanvasRef.current = canvas;

    canvas.on('object:added', (e) => {
      if (e.target && e.target.controls) {
        e.target.controls.mtr = customRotateControl;
      }
      setHasElements(true);
      debouncedAutoSave();
    });

    const syncClipPath = (obj: FabricObject) => {
      const mask = clipPathRef.current;
      if (!mask) return;
      const targetId = (mask as any)._targetId;
      // If the moved object IS the border element, update mask position
      if ((obj as any)._customId === targetId || (obj as any)._id === targetId) {
        // Recompute mask position to match border
        const srcObj = obj;
        const w = (srcObj.width || 200) * (srcObj.scaleX || 1);
        const h = (srcObj.height || 200) * (srcObj.scaleY || 1);
        mask.set({
          left: srcObj.left,
          top: srcObj.top,
          scaleX: w / (mask.width || 200),
          scaleY: h / (mask.height || 200),
          angle: srcObj.angle || 0,
          originX: srcObj.originX || 'left',
          originY: srcObj.originY || 'top',
        });
        canvas.renderAll();
      }
    };
    const handleSelection = () => {
      const activeObj = canvas.getActiveObject();
      if (!activeObj) {
        setSelectedElement(null);
        setIsMultiSelection(false);
        setIsGroupSelection(false);
        return;
      }

      if (activeObj instanceof ActiveSelection || activeObj.type === 'activeSelection') {
        setSelectedElement(null);
        setIsMultiSelection(true);
        setIsGroupSelection(false);
      } else {
        setIsMultiSelection(false);
        setIsGroupSelection(activeObj.type === 'group');
        updateSelectedProps(activeObj);

        // Sync arc text state if selected
        if ((activeObj as any)._isArcText) {
          setArcMode(true);
          setArcRadius((activeObj as any)._arcRadius || 80);
          setArcSpacing((activeObj as any)._arcSpacing || 1.0);
          setArcStartAngle((activeObj as any)._arcStartAngle || -90);
          setArcPosition((activeObj as any)._arcPosition || 'top');
          setTextInput((activeObj as any)._arcText || '');
          setTextFontSize((activeObj as any)._arcFontSize || 32);
          setTextFontFamily((activeObj as any)._arcFontFamily || 'Arial');
          setTextBold((activeObj as any)._arcFontBold || false);
          setTextItalic((activeObj as any)._arcFontItalic || false);
        }
      }
    };



    canvas.on('selection:created', handleSelection);
    canvas.on('selection:updated', handleSelection);
    canvas.on('selection:cleared', handleSelection);

    // Panning & zooming state
    let isDragging = false;
    let isSpaceDown = false;
    let lastPosX = 0;
    let lastPosY = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if an input is focused or we are drawing
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        isSpaceDown = true;
        if (!canvas.isDrawingMode) {
          canvas.defaultCursor = 'grab';
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        isSpaceDown = false;
        isDragging = false;
        canvas.defaultCursor = 'default';
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // When user starts interacting with canvas directly, restore all objects' evented state
    // This undoes the temporary evented:false we set when selecting from the layer panel
    canvas.on('mouse:down', (opt) => {
      const evt = opt.e;

      // Handle middle click OR Space + left click OR Hand Tool for panning
      if ((isSpaceDown || evt.button === 1 || isHandModeRef.current) && !canvas.isDrawingMode) {
        evt.preventDefault();
        evt.stopPropagation();
        isDragging = true;
        canvas.selection = false;
        lastPosX = evt.clientX;
        lastPosY = evt.clientY;
        canvas.defaultCursor = 'grabbing';
        return;
      }

      const allObjs = canvas.getObjects();
      let needsRender = false;
      allObjs.forEach(obj => {
        if ((obj as any)._eventedDisabledByPanel) {
          obj.set('evented', true);
          delete (obj as any)._eventedDisabledByPanel;
          needsRender = true;
        }
      });
      if (needsRender) canvas.renderAll();
    });

    canvas.on('mouse:move', (opt) => {
      if (isDragging) {
        const e = opt.e;
        const vpt = canvas.viewportTransform;
        if (vpt) {
          vpt[4] += e.clientX - lastPosX;
          vpt[5] += e.clientY - lastPosY;
          canvas.requestRenderAll();
          lastPosX = e.clientX;
          lastPosY = e.clientY;
        }
      }
    });

    canvas.on('mouse:up', (opt) => {
      if (isDragging) {
        if (canvas.viewportTransform) {
          canvas.setViewportTransform(canvas.viewportTransform); // update coords
        }
        isDragging = false;
        canvas.selection = true;
        canvas.defaultCursor = isSpaceDown ? 'grab' : 'default';
        if (isHandModeRef.current) {
          setIsHandMode(false);
          isHandModeRef.current = false;
        }
        canvas.requestRenderAll();
      }
    });

    canvas.on('mouse:wheel', (opt) => {
      const delta = opt.e.deltaY;
      let zoom = canvas.getZoom();
      // Adjust zoom speed
      zoom *= 0.999 ** delta;
      if (zoom > 20) zoom = 20; // max 2000%
      if (zoom < 0.05) zoom = 0.05; // min 5%

      canvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY } as Point, zoom);
      opt.e.preventDefault();
      opt.e.stopPropagation();

      setZoom(Math.round(zoom * 100));
    });

    const updateAllThumbnails = () => {
      setCanvasElements(prev => {
        let changed = false;
        const next = prev.map(el => {
          try {
            const thumb = generateThumbnail(el.fabricObj);
            if (el.thumbnailUrl !== thumb) {
              changed = true;
              return { ...el, thumbnailUrl: thumb };
            }
          } catch (e) { }
          return el;
        });
        return changed ? next : prev;
      });
    };

    canvas.on('object:modified', (e) => {
      if (e.target) {
        updateSelectedProps(e.target);
        syncClipPath(e.target);
      }
      debouncedAutoSave();
      updateAllThumbnails();
    });

    canvas.on('object:added', (e) => {
      if (e.target && e.target.controls) {
        e.target.controls.mtr = customRotateControl;
      }
      setHasElements(true);
      debouncedAutoSave();
      setTimeout(updateAllThumbnails, 50);
    });

    canvas.on('object:removed', () => {
      setHasElements(canvas.getObjects().length > 0);
      debouncedAutoSave();
    });

    canvas.on('object:moving', (e) => {
      if (e.target) {
        updateSelectedProps(e.target);
        syncClipPath(e.target);
      }
      debouncedAutoSave();
    });

    canvas.on('object:scaling', (e) => {
      if (e.target) {
        updateSelectedProps(e.target);
        syncClipPath(e.target);
      }
      debouncedAutoSave();
    });

    canvas.on('object:rotating', (e) => {
      if (e.target) {
        updateSelectedProps(e.target);
        syncClipPath(e.target);
      }
      debouncedAutoSave();
    });

    // Track brush strokes as canvas elements
    canvas.on('path:created', (e: any) => {
      const path = e.path;
      if (path) {
        brushStrokeCount.current += 1;
        const id = uuidv4();
        const name = `画笔笔画 ${brushStrokeCount.current}`;
        (path as any)._customId = id;
        (path as any)._customName = name;
        (path as any)._sourceType = 'brush';

        const newEl: CanvasElement = { id, name, fabricObj: path, thumbnailUrl: generateThumbnail(path) };
        setCanvasElements(prev => [...prev, newEl]);
        setHasElements(true);
      }
    });

    // Session restoration disabled by user request

    // Handle resize
    const handleResize = () => {
      if (container && canvas) {
        canvas.setDimensions({
          width: container.clientWidth,
          height: container.clientHeight,
        });
        canvas.renderAll();
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      canvas.dispose();
      fabricCanvasRef.current = null;
    };
  }, []);

  // Auto-disable drawing mode when switching away from brush tab
  useEffect(() => {
    if (activeTab !== 'brush' && isDrawing) {
      setIsDrawing(false);
      const canvas = fabricCanvasRef.current;
      if (canvas) {
        canvas.isDrawingMode = false;
      }
    }
  }, [activeTab]);

  const updateSelectedProps = (obj: FabricObject) => {
    const el = canvasElements.find(e => e.fabricObj === obj);
    if (el) {
      setSelectedElement(el);
    } else {
      // Create entry for unknown object 
      const newEl: CanvasElement = {
        id: (obj as any)._customId || uuidv4(),
        name: (obj as any)._customName || 'Element',
        category: (obj as any)._customCategory,
        fabricObj: obj,
      };
      setSelectedElement(newEl);
    }

    setPropX(Math.round(obj.left || 0));
    setPropY(Math.round(obj.top || 0));
    setPropW(Math.round((obj.width || 0) * (obj.scaleX || 1)));
    setPropH(Math.round((obj.height || 0) * (obj.scaleY || 1)));
    setPropAngle(Math.round(obj.angle || 0));

  };

  // Add element to canvas (supports both SVG and PNG)
  const addElementToCanvas = async (element: PresetElement) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    try {
      let img: any;

      if (element.type === 'svg') {
        let svgContent = element.svg;

        if (element.svgUrl && !svgContent) {
          const response = await fetch(element.svgUrl);
          svgContent = await response.text();
        }

        if (svgContent) {
          // SVG path: replace currentColor, black, and #000000 with active metal color
          let processedSvg = svgContent
            .replace(/currentColor/g, metalColor.color)
            .replace(/fill="#000000"/g, `fill="${metalColor.color}"`)
            .replace(/fill="black"/g, `fill="${metalColor.color}"`)
            .replace(/ns\d+:/g, '');

          // Instead of passing a data URL string to FabricImage (which embeds an <image> element that Illustrator ignores),
          // we parse the SVG path strings natively so they export as proper <path> or <g> elements.
          const { objects, options } = await loadSVGFromString(processedSvg);
          if (!objects || objects.length === 0) {
            showToast('无法解析SVG矢量数据', 'error');
            return;
          }
          const group = util.groupSVGElements(objects, options);
          img = group as any;
        } else {
          showToast('元素数据不完整', 'error');
          return;
        }
      } else if (element.type === 'png' && element.imageUrl) {
        // PNG path: load directly from URL
        img = await FabricImage.fromURL(element.imageUrl, {}, { crossOrigin: 'anonymous' });
      } else {
        showToast('元素数据不完整', 'error');
        return;
      }

      const id = uuidv4();
      const size = 120;
      const scaleX = size / (img.width || 100);
      const scaleY = size / (img.height || 100);
      const scale = Math.min(scaleX, scaleY);

      img.set({
        left: (canvas.width! / 2) - (size / 2) + Math.random() * 40 - 20,
        top: (canvas.height! / 2) - (size / 2) + Math.random() * 40 - 20,
        scaleX: scale,
        scaleY: scale,
        cornerColor: '#ff8c42',
        cornerStrokeColor: '#ff8c42',
        borderColor: '#ff8c42',
        cornerSize: 10,
        transparentCorners: false,
        cornerStyle: 'circle',
        borderScaleFactor: 2,
      });

      (img as any)._customId = id;
      (img as any)._customName = element.nameCn;
      (img as any)._customCategory = element.category;
      (img as any)._sourceType = element.type;
      (img as any)._presetId = element.id;
      (img as any)._customColorId = metalColor.id;

      canvas.add(img);
      canvas.setActiveObject(img);

      // Apply active mask to new non-border elements
      if (clipPathRef.current && element.category !== 'borders') {
        img.clipPath = clipPathRef.current;
      }

      canvas.renderAll();

      const newEl: CanvasElement = { id, name: element.nameCn, category: element.category, fabricObj: img };
      setCanvasElements(prev => [...prev, newEl]);
      setSelectedElement(newEl);
      setHasElements(true);
      updateSelectedProps(img);

      showToast(`已添加 ${element.nameCn}`, 'success');
    } catch (err) {
      console.error('Failed to add element:', err);
      showToast('添加元素失败', 'error');
    }
  };

  // Add AI image to canvas
  const addImageToCanvas = async (dataUrl: string, name: string) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    try {
      const img = await FabricImage.fromURL(dataUrl, {}, {
        crossOrigin: 'anonymous',
      });

      const id = uuidv4();
      const maxSize = 180;
      const scaleX = maxSize / (img.width || 200);
      const scaleY = maxSize / (img.height || 200);
      const scale = Math.min(scaleX, scaleY);

      img.set({
        left: (canvas.width! / 2) - (maxSize / 2) + Math.random() * 40 - 20,
        top: (canvas.height! / 2) - (maxSize / 2) + Math.random() * 40 - 20,
        scaleX: scale,
        scaleY: scale,
        cornerColor: '#00d4ff',
        cornerStrokeColor: '#00d4ff',
        borderColor: '#00d4ff',
        cornerSize: 10,
        transparentCorners: false,
        cornerStyle: 'circle',
        borderScaleFactor: 2,
      });

      (img as any)._customId = id;
      (img as any)._customName = name;

      canvas.add(img);
      canvas.setActiveObject(img);

      // Apply active mask to new elements
      if (clipPathRef.current) {
        img.clipPath = clipPathRef.current;
      }

      canvas.renderAll();

      const newEl: CanvasElement = { id, name, fabricObj: img };
      setCanvasElements(prev => [...prev, newEl]);
      setSelectedElement(newEl);
      setHasElements(true);
      updateSelectedProps(img);

      showToast(`已添加 AI 生成: ${name}`, 'success');
    } catch (err) {
      console.error('Failed to add image:', err);
      showToast('添加元素失败', 'error');
    }
  };

  // Add custom text to canvas
  const addTextToCanvas = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !textInput.trim()) return;

    if (arcMode) {
      addArcTextToCanvas();
      return;
    }

    const id = uuidv4();
    const textbox = new Textbox(textInput, {
      left: (canvas.width! / 2) - 80 + Math.random() * 40 - 20,
      top: (canvas.height! / 2) - 20 + Math.random() * 40 - 20,
      fontSize: textFontSize,
      fontFamily: textFontFamily,
      fill: metalColor.color,
      fontWeight: textBold ? 'bold' : 'normal',
      fontStyle: textItalic ? 'italic' : 'normal',
      width: 200,
      editable: true,
      cornerColor: '#ff8c42',
      cornerStrokeColor: '#ff8c42',
      borderColor: '#ff8c42',
      cornerSize: 10,
      transparentCorners: false,
      cornerStyle: 'circle',
      borderScaleFactor: 2,
    });

    (textbox as any)._customId = id;
    (textbox as any)._customName = `文字: ${textInput.slice(0, 8)}`;
    (textbox as any)._isText = true;
    (textbox as any)._customColorId = metalColor.id;

    canvas.add(textbox);
    canvas.setActiveObject(textbox);

    // Apply active mask to new text elements
    if (clipPathRef.current) {
      textbox.clipPath = clipPathRef.current;
    }

    canvas.renderAll();

    const newEl: CanvasElement = { id, name: `文字: ${textInput.slice(0, 8)}`, fabricObj: textbox };
    setCanvasElements(prev => [...prev, newEl]);
    setSelectedElement(newEl);
    setHasElements(true);
    updateSelectedProps(textbox);
    showToast('已添加文字', 'success');
  };

  // Helper to construct natively curved text using a Fabric Group
  const createArcTextGroup = (params: {
    text: string,
    radius: number,
    fontSize: number,
    fontWeight: string,
    fontStyle: string,
    fontFamily: string,
    color: string,
    spacing: number,
    isBottom: boolean,
    startAngle: number
  }) => {
    const { text, radius, fontSize, fontWeight, fontStyle, fontFamily, color, spacing, isBottom, startAngle } = params;
    const chars = text.split('');

    // Create hidden canvas to measure true text widths
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.font = `${fontWeight === 'bold' ? 'bold' : 'normal'} ${fontStyle === 'italic' ? 'italic' : 'normal'} ${fontSize}px "${fontFamily}", Arial`;

    const extraSpace = (spacing - 1.0) * fontSize * 0.5;
    const charWidths = chars.map(c => (ctx ? ctx.measureText(c).width : fontSize * 0.6) + extraSpace);
    const totalWidth = charWidths.reduce((a, b) => a + b, 0);
    const totalAngle = totalWidth / radius;

    const startRad = (startAngle * Math.PI) / 180;

    let currentAngle = isBottom
      ? startRad + totalAngle / 2
      : startRad - totalAngle / 2;

    const textObjects = chars.map((char, i) => {
      const charSpan = charWidths[i] / radius;
      const angle = isBottom
        ? currentAngle - charSpan / 2
        : currentAngle + charSpan / 2;

      const t = new Text(char, {
        fontSize,
        fontFamily,
        fontWeight: fontWeight === 'bold' ? 'bold' : 'normal',
        fontStyle: fontStyle === 'italic' ? 'italic' : 'normal',
        fill: color,
        originX: 'center',
        originY: isBottom ? 'top' : 'bottom',
        left: Math.cos(angle) * radius,
        top: Math.sin(angle) * radius,
        angle: (isBottom ? angle - Math.PI / 2 : angle + Math.PI / 2) * 180 / Math.PI,
      });

      currentAngle += isBottom ? -charSpan : charSpan;
      return t;
    });

    return new Group(textObjects, {
      subTargetCheck: false,
      interactive: true,
      cornerColor: '#ff8c42',
      cornerStrokeColor: '#ff8c42',
      borderColor: '#ff8c42',
      cornerSize: 10,
      transparentCorners: false,
      cornerStyle: 'circle',
      borderScaleFactor: 2,
    });
  };

  // Real-time update for selected arc text
  const refreshArcTextObject = (obj: any, overrides: any = {}) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !obj || !obj._isArcText) return;

    const params = {
      text: overrides.text !== undefined ? overrides.text : (obj._arcText || textInput),
      radius: overrides.radius !== undefined ? overrides.radius : (obj._arcRadius || arcRadius),
      spacing: overrides.spacing !== undefined ? overrides.spacing : (obj._arcSpacing || arcSpacing),
      startAngle: overrides.startAngle !== undefined ? overrides.startAngle : (obj._arcStartAngle || arcStartAngle),
      isBottom: overrides.position !== undefined ? (overrides.position === 'bottom') : ((obj._arcPosition || arcPosition) === 'bottom'),
      fontSize: overrides.fontSize !== undefined ? overrides.fontSize : (obj._arcFontSize || textFontSize),
      fontFamily: overrides.fontFamily !== undefined ? overrides.fontFamily : (obj._arcFontFamily || textFontFamily),
      fontWeight: overrides.bold !== undefined ? (overrides.bold ? 'bold' : 'normal') : (obj._arcFontBold ? 'bold' : 'normal'),
      fontStyle: overrides.italic !== undefined ? (overrides.italic ? 'italic' : 'normal') : (obj._arcFontItalic ? 'italic' : 'normal'),
      color: overrides.color !== undefined ? overrides.color : metalColor.color,
    };

    const newGroup = createArcTextGroup(params);
    newGroup.set({
      originX: 'center',
      originY: 'center',
    });

    // Support retaining the visual center of the group during updates
    const center = obj.getCenterPoint();
    newGroup.set({
      left: center.x,
      top: center.y,
      scaleX: obj.scaleX,
      scaleY: obj.scaleY,
      angle: obj.angle,
      flipX: obj.flipX,
      flipY: obj.flipY,
    });

    // Update metadata
    (newGroup as any)._customId = obj._customId;
    (newGroup as any)._customName = obj._customName;
    (newGroup as any)._isArcText = true;
    (newGroup as any)._customColorId = obj._customColorId || metalColor.id;
    (newGroup as any)._arcText = params.text;
    (newGroup as any)._arcRadius = params.radius;
    (newGroup as any)._arcSpacing = params.spacing;
    (newGroup as any)._arcStartAngle = params.startAngle;
    (newGroup as any)._arcPosition = params.isBottom ? 'bottom' : 'top';
    (newGroup as any)._arcFontSize = params.fontSize;
    (newGroup as any)._arcFontFamily = params.fontFamily;
    (newGroup as any)._arcFontBold = params.fontWeight === 'bold';
    (newGroup as any)._arcFontItalic = params.fontStyle === 'italic';

    if (obj.clipPath) {
      newGroup.clipPath = obj.clipPath;
    }

    const isSelected = canvas.getActiveObject() === obj;
    canvas.remove(obj);
    canvas.add(newGroup);

    if (isSelected) {
      canvas.setActiveObject(newGroup);
    }

    setCanvasElements(prev => prev.map(el => {
      if (el.fabricObj === obj) {
        return { ...el, fabricObj: newGroup };
      }
      return el;
    }));

    if (isSelected) {
      setSelectedElement(prev => {
        if (prev && prev.fabricObj === obj) {
          return { ...prev, fabricObj: newGroup };
        }
        return prev;
      });
    }

    canvas.renderAll();
  };

  // Add arc/circular text to canvas
  const addArcTextToCanvas = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !textInput.trim()) return;

    const radius = arcRadius;
    const fontSize = textFontSize;
    const fontWeight = textBold ? 'bold' : 'normal';
    const fontStyle = textItalic ? 'italic' : 'normal';
    const color = metalColor.color;
    const isBottom = arcPosition === 'bottom';
    const text = textInput.trim();

    const group = createArcTextGroup({
      text,
      radius,
      fontSize,
      fontWeight,
      fontStyle,
      fontFamily: textFontFamily,
      color,
      spacing: arcSpacing,
      isBottom,
      startAngle: arcStartAngle
    });

    const id = uuidv4();
    group.set({
      left: canvas.width! / 2,
      top: canvas.height! / 2,
      originX: 'center',
      originY: 'center',
    });

    (group as any)._customId = id;
    (group as any)._customName = `艺术字: ${text.slice(0, 8)}`;
    (group as any)._isArcText = true;
    (group as any)._customColorId = metalColor.id;
    // Store arc parameters for editing
    (group as any)._arcText = text;
    (group as any)._arcRadius = radius;
    (group as any)._arcSpacing = arcSpacing;
    (group as any)._arcStartAngle = arcStartAngle;
    (group as any)._arcPosition = arcPosition;
    (group as any)._arcFontSize = fontSize;
    (group as any)._arcFontFamily = textFontFamily;
    (group as any)._arcFontBold = textBold;
    (group as any)._arcFontItalic = textItalic;

    canvas.add(group);
    canvas.setActiveObject(group);

    if (clipPathRef.current) {
      group.clipPath = clipPathRef.current;
    }

    canvas.renderAll();

    const newEl: CanvasElement = { id, name: `艺术字: ${text.slice(0, 8)}`, fabricObj: group };
    setCanvasElements(prev => [...prev, newEl]);
    setSelectedElement(newEl);
    setHasElements(true);
    updateSelectedProps(group);
    showToast('已添加艺术字 ✨', 'success');
  };

  // Update text properties on selected text element
  const updateTextProperty = (prop: string, value: string | number | boolean) => {
    if (!selectedElement) return;
    const obj = selectedElement.fabricObj;
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (obj instanceof Textbox) {
      switch (prop) {
        case 'fontSize':
          obj.set('fontSize', value as number);
          break;
        case 'fontFamily':
          obj.set('fontFamily', value as string);
          break;
        case 'fill':
          obj.set('fill', value as string);
          break;
        case 'fontWeight':
          obj.set('fontWeight', value ? 'bold' : 'normal');
          break;
        case 'fontStyle':
          obj.set('fontStyle', value ? 'italic' : 'normal');
          break;
      }
      obj.setCoords();
      canvas.renderAll();
    } else if ((obj as any)._isArcText) {
      // For arc text, update metadata and refresh
      refreshArcTextObject(obj, {
        [prop === 'fontSize' ? 'fontSize' : prop === 'fontFamily' ? 'fontFamily' : prop === 'fill' ? 'color' : prop === 'fontWeight' ? 'bold' : 'italic']: value
      });
    }
  };

  // AI Generation (simulated with SVG generation)
  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiResults([]);

    // Simulate AI generation with dynamically created SVGs
    await new Promise(resolve => setTimeout(resolve, 1500));

    const prompt = aiPrompt.trim();
    const generatedSvgs = generateAiSvgs(prompt);
    setAiResults(generatedSvgs);
    setAiLoading(false);
  };

  // Generate themed SVGs based on prompt
  const generateAiSvgs = (prompt: string): string[] => {
    const svgs: string[] = [];

    // Generate 4 variations
    for (let i = 0; i < 4; i++) {
      const seed = prompt.charCodeAt(0) + i * 37;
      const svg = createGenerativeSvg(prompt, seed, i);
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      svgs.push(URL.createObjectURL(blob));
    }

    return svgs;
  };

  // Create a generative SVG based on the prompt
  const createGenerativeSvg = (prompt: string, seed: number, variation: number): string => {
    const hash = (s: number) => ((s * 9301 + 49297) % 233280) / 233280;
    const r = (min: number, max: number) => Math.floor(hash(seed + variation * 100) * (max - min) + min);

    // Different generation strategies based on variation
    const strategies = [
      // Strategy 0: Organic/floral shape
      () => {
        const petals = r(5, 12);
        let paths = '';
        for (let p = 0; p < petals; p++) {
          const angle = (p / petals) * Math.PI * 2;
          const len = r(30, 60);
          const cx = 100 + Math.cos(angle) * len * 0.5;
          const cy = 100 + Math.sin(angle) * len * 0.5;
          const ex = 100 + Math.cos(angle) * len;
          const ey = 100 + Math.sin(angle) * len;
          const cp1x = cx + Math.cos(angle + 0.5) * 20;
          const cp1y = cy + Math.sin(angle + 0.5) * 20;
          const cp2x = cx + Math.cos(angle - 0.5) * 20;
          const cp2y = cy + Math.sin(angle - 0.5) * 20;
          paths += `<path d="M100,100 Q${cp1x},${cp1y} ${ex},${ey} Q${cp2x},${cp2y} 100,100" fill="currentColor" opacity="0.8"/>`;
        }
        return `<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><g fill="currentColor">${paths}<circle cx="100" cy="100" r="12"/><text x="100" y="190" text-anchor="middle" font-size="10" fill="currentColor" font-family="serif">${prompt}</text></g></svg>`;
      },
      // Strategy 1: Geometric/mandala
      () => {
        const sides = r(6, 10);
        let polygons = '';
        for (let ring = 0; ring < 3; ring++) {
          const radius = 30 + ring * 25;
          let points = '';
          for (let s = 0; s <= sides; s++) {
            const angle = (s / sides) * Math.PI * 2 - Math.PI / 2;
            const x = 100 + Math.cos(angle) * radius;
            const y = 100 + Math.sin(angle) * radius;
            points += `${x},${y} `;
          }
          polygons += `<polygon points="${points.trim()}" fill="${ring === 1 ? 'var(--bg-primary, #0a0a0f)' : 'currentColor'}" stroke="currentColor" stroke-width="2"/>`;
        }
        return `<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><g>${polygons}<circle cx="100" cy="100" r="8" fill="currentColor"/><text x="100" y="190" text-anchor="middle" font-size="10" fill="currentColor" font-family="serif">${prompt}</text></g></svg>`;
      },
      // Strategy 2: Abstract creature silhouette
      () => {
        const bodyWidth = r(25, 45);
        const bodyHeight = r(40, 70);
        let parts = `<ellipse cx="100" cy="100" rx="${bodyWidth}" ry="${bodyHeight}" fill="currentColor"/>`;
        // Add appendages
        const appendages = r(4, 8);
        for (let a = 0; a < appendages; a++) {
          const angle = (a / appendages) * Math.PI * 2;
          const len = r(20, 50);
          const ex = 100 + Math.cos(angle) * (bodyWidth + len);
          const ey = 100 + Math.sin(angle) * (bodyHeight * 0.8 + len * 0.5);
          const mx = 100 + Math.cos(angle) * bodyWidth;
          const my = 100 + Math.sin(angle) * bodyHeight * 0.6;
          parts += `<path d="M${mx},${my} Q${(mx + ex) / 2 + r(-15, 15)},${(my + ey) / 2 + r(-15, 15)} ${ex},${ey}" stroke="currentColor" stroke-width="${r(3, 8)}" fill="none" stroke-linecap="round"/>`;
        }
        // Eyes
        parts += `<circle cx="90" cy="85" r="4" fill="var(--bg-primary, #0a0a0f)"/>`;
        parts += `<circle cx="110" cy="85" r="4" fill="var(--bg-primary, #0a0a0f)"/>`;
        return `<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><g>${parts}<text x="100" y="190" text-anchor="middle" font-size="10" fill="currentColor" font-family="serif">${prompt}</text></g></svg>`;
      },
      // Strategy 3: Decorative frame / border
      () => {
        let frame = `<rect x="20" y="20" width="160" height="160" rx="10" fill="none" stroke="currentColor" stroke-width="4"/>`;
        frame += `<rect x="30" y="30" width="140" height="140" rx="6" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
        // Corner ornaments
        const corners = [[25, 25], [175, 25], [25, 175], [175, 175]];
        corners.forEach(([cx, cy]) => {
          frame += `<circle cx="${cx}" cy="${cy}" r="8" fill="currentColor"/>`;
          frame += `<circle cx="${cx}" cy="${cy}" r="4" fill="var(--bg-primary, #0a0a0f)"/>`;
        });
        // Center text
        frame += `<text x="100" y="105" text-anchor="middle" font-size="18" font-weight="bold" fill="currentColor" font-family="serif">${prompt}</text>`;
        // Decorative lines
        frame += `<line x1="45" y1="80" x2="155" y2="80" stroke="currentColor" stroke-width="1" opacity="0.5"/>`;
        frame += `<line x1="45" y1="120" x2="155" y2="120" stroke="currentColor" stroke-width="1" opacity="0.5"/>`;
        return `<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><g>${frame}</g></svg>`;
      },
    ];

    return strategies[variation % strategies.length]();
  };

  // Property update handlers
  const updateProperty = (prop: string, value: number) => {
    if (!selectedElement) return;
    const obj = selectedElement.fabricObj;
    const canvas = fabricCanvasRef.current;
    if (!canvas || !obj) return;

    switch (prop) {
      case 'x':
        obj.set('left', value);
        setPropX(value);
        break;
      case 'y':
        obj.set('top', value);
        setPropY(value);
        break;
      case 'w': {
        const newScaleX = value / (obj.width || 1);
        obj.set('scaleX', newScaleX);
        setPropW(value);
        break;
      }
      case 'h': {
        const newScaleY = value / (obj.height || 1);
        obj.set('scaleY', newScaleY);
        setPropH(value);
        break;
      }
      case 'angle':
        obj.set('angle', value);
        setPropAngle(value);
        break;

    }

    obj.setCoords();
    canvas.renderAll();
  };

  // Delete selected element(s)
  const deleteSelected = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObj = canvas.getActiveObject();
    if (!activeObj) return;

    if (activeObj.type === 'activeSelection' && (activeObj as any)._objects) {
      (activeObj as any)._objects.forEach((obj: any) => canvas.remove(obj));
    } else {
      canvas.remove(activeObj);
    }

    canvas.discardActiveObject();
    canvas.renderAll();

    const remainingObjs = canvas.getObjects();

    // Cleanup mask state if the border/mask element was deleted
    const deletedIds = new Set(
      canvasElements
        .filter(e => !remainingObjs.includes(e.fabricObj))
        .map(e => e.id)
    );
    if (clipElementId && deletedIds.has(clipElementId)) {
      // Remove clipPath from all remaining objects
      remainingObjs.forEach(obj => { obj.clipPath = undefined; });
      canvas.clipPath = undefined;
      setClipElementId(null);
      clipPathRef.current = null;
      canvas.renderAll();
    }

    setCanvasElements(prev => prev.filter(e => remainingObjs.includes(e.fabricObj)));
    setSelectedElement(null);
    setIsMultiSelection(false);
    setIsGroupSelection(false);
    setHasElements(remainingObjs.length > 0);
    showToast('已删除元素', 'success');
  };

  // Duplicate selected element
  const duplicateSelected = async () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const activeObj = canvas.getActiveObject();
    if (!activeObj) return;

    try {
      const cloned = await activeObj.clone();

      canvas.discardActiveObject();

      cloned.set({
        left: (cloned.left || 0) + 20,
        top: (cloned.top || 0) + 20
      });

      const newElements: CanvasElement[] = [];

      if (cloned.type === 'activeSelection') {
        const clonedObjects = (cloned as any).getObjects();
        clonedObjects.forEach((obj: any) => {
          const id = uuidv4();
          obj._customId = id;
          obj._customName = obj._customName ? `${obj._customName} (副本)` : '副本';
          obj._customCategory = (activeObj as any)._objects ? (activeObj as any)._objects[0]?._customCategory : (activeObj as any)._customCategory;
          const origObj = (activeObj as any)._objects ? (activeObj as any)._objects.find((o: any) => o._customId === (obj as any)._customId?.replace(/副本/g, '').trim() || o.type === obj.type) : activeObj;
          if (origObj) {
            obj._sourceType = origObj._sourceType;
            obj._presetId = origObj._presetId;
            obj._isText = origObj._isText;
            obj._customColorId = origObj._customColorId;
          }
          canvas.add(obj);
          newElements.push({ id, name: obj._customName, category: obj._customCategory, fabricObj: obj });
        });
        // We do not add the activeSelection to the canvas itself
        canvas.setActiveObject(cloned);
      } else {
        const id = uuidv4();
        (cloned as any)._customId = id;
        (cloned as any)._customName = (activeObj as any)._customName ? `${(activeObj as any)._customName} (副本)` : '副本';
        (cloned as any)._customCategory = (activeObj as any)._customCategory;
        (cloned as any)._sourceType = (activeObj as any)._sourceType;
        (cloned as any)._presetId = (activeObj as any)._presetId;
        (cloned as any)._isText = (activeObj as any)._isText;
        (cloned as any)._customColorId = (activeObj as any)._customColorId;
        canvas.add(cloned);
        newElements.push({ id, name: (cloned as any)._customName, category: (cloned as any)._customCategory, fabricObj: cloned });
        canvas.setActiveObject(cloned);
      }

      setCanvasElements(prev => [...prev, ...newElements]);

      if (newElements.length === 1) {
        setSelectedElement(newElements[0]);
      } else {
        setSelectedElement(null);
        setIsMultiSelection(true);
        setIsGroupSelection(false);
      }

      canvas.requestRenderAll();
      showToast('已复制元素', 'success');
    } catch (err) {
      console.error('Clone failed:', err);
      showToast('复制失败', 'error');
    }
  };

  // Group elements
  const groupElements = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const activeObjects = canvas.getActiveObjects();
    if (activeObjects.length > 1) {
      canvas.discardActiveObject();
      activeObjects.forEach((obj: any) => canvas.remove(obj));

      const group = new Group(activeObjects, {
        interactive: true,
        subTargetCheck: false,
      });
      canvas.add(group);

      // Update our custom element tracking
      const newEl: CanvasElement = { id: uuidv4(), name: '编组', fabricObj: group };
      setCanvasElements(prev => {
        const filtered = prev.filter(e => !activeObjects.includes(e.fabricObj));
        return [...filtered, newEl];
      });

      canvas.setActiveObject(group);
      canvas.requestRenderAll();
      setIsMultiSelection(false);
      setIsGroupSelection(true);
      setSelectedElement(newEl);
      showToast('已编组', 'success');
    }
  };

  // Ungroup elements
  const ungroupElements = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObj = canvas.getActiveObject();
    if (activeObj && activeObj.type === 'group') {
      const objs = (activeObj as any).removeAll();
      canvas.remove(activeObj);

      // Add restored objects back to canvas
      objs.forEach((obj: any) => canvas.add(obj));

      const sel = new ActiveSelection(objs, { canvas });
      canvas.setActiveObject(sel);

      // Update our custom element tracking
      setCanvasElements(prev => {
        const filtered = prev.filter(e => e.fabricObj !== activeObj);
        const newEls = objs.map((obj: any) => ({
          id: obj._customId || uuidv4(),
          name: obj._customName || '拆分元素',
          fabricObj: obj
        }));
        return [...filtered, ...newEls];
      });

      canvas.requestRenderAll();
      setIsMultiSelection(true);
      setIsGroupSelection(false);
      setSelectedElement(null);
      showToast('已解散编组', 'success');
    }
  };

  // Flip elements horizontally
  const flipHorizontal = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObjects = canvas.getActiveObjects();
    if (activeObjects.length === 0) return;

    activeObjects.forEach(obj => {
      obj.set('flipX', !obj.flipX);
    });

    canvas.requestRenderAll();
  };

  // Flip elements vertically
  const flipVertical = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObjects = canvas.getActiveObjects();
    if (activeObjects.length === 0) return;

    activeObjects.forEach(obj => {
      obj.set('flipY', !obj.flipY);
    });

    canvas.requestRenderAll();
  };

  // Layer operations
  const bringForward = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !selectedElement) return;
    canvas.bringObjectForward(selectedElement.fabricObj);

    setCanvasElements(prev => {
      const idx = prev.findIndex(c => c.id === selectedElement.id);
      if (idx > -1 && idx < prev.length - 1) {
        const next = [...prev];
        [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
        return next;
      }
      return prev;
    });

    canvas.renderAll();
  };

  const sendBackward = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !selectedElement) return;
    canvas.sendObjectBackwards(selectedElement.fabricObj);

    setCanvasElements(prev => {
      const idx = prev.findIndex(c => c.id === selectedElement.id);
      if (idx > 0) {
        const next = [...prev];
        [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
        return next;
      }
      return prev;
    });

    canvas.renderAll();
  };

  const moveLayer = (e: React.MouseEvent, el: CanvasElement, direction: 'up' | 'down') => {
    e.stopPropagation();
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (direction === 'up') {
      canvas.bringObjectForward(el.fabricObj);
      setCanvasElements(prev => {
        const idx = prev.findIndex(c => c.id === el.id);
        if (idx > -1 && idx < prev.length - 1) {
          const next = [...prev];
          [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
          return next;
        }
        return prev;
      });
    } else {
      canvas.sendObjectBackwards(el.fabricObj);
      setCanvasElements(prev => {
        const idx = prev.findIndex(c => c.id === el.id);
        if (idx > 0) {
          const next = [...prev];
          [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
          return next;
        }
        return prev;
      });
    }

    canvas.renderAll();
  };

  const handleLayerDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIdx(index);
    // Set a ghost image or effect if desired
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
    }
  };

  const handleLayerDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
  };

  const handleLayerDrop = (e: React.DragEvent, targetUIIdx: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === targetUIIdx) {
      setDraggedIdx(null);
      return;
    }

    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    // canvasElements order: 0 is bottom (back), last is top (front)
    // UI displays them reversed: UI index 0 is top (front)
    const sourceIdx = canvasElements.length - 1 - draggedIdx;
    const targetIdx = canvasElements.length - 1 - targetUIIdx;

    const newElements = [...canvasElements];
    const [movedItem] = newElements.splice(sourceIdx, 1);
    newElements.splice(targetIdx, 0, movedItem);

    setCanvasElements(newElements);

    // Sync with Fabric stack
    movedItem.fabricObj.moveTo(targetIdx);
    canvas.renderAll();

    setDraggedIdx(null);
  };


  // Zoom function for UI controls
  const handleZoom = (delta: number) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    let currentScale = canvas.getZoom();
    const currentZoom = Math.round(currentScale * 100);
    const newZoom = Math.max(5, Math.min(2000, currentZoom + delta));
    const scale = newZoom / 100;

    // Zoom to center of the visible area
    const center = canvas.getCenterPoint();
    canvas.zoomToPoint(new Point(center.x, center.y), scale);

    setZoom(newZoom);
  };

  // Export
  const handleExport = (format: 'png' | 'svg') => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (format === 'png') {
      const dataUrl = canvas.toDataURL({
        format: 'png',
        multiplier: 2,
      });
      const link = document.createElement('a');
      link.download = 'metalforge-design.png';
      link.href = dataUrl;
      link.click();
    } else {
      const svgData = canvas.toSVG();
      const blob = new Blob([svgData], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = 'metalforge-design.svg';
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    }

    setShowExport(false);
    showToast(`已导出 ${format.toUpperCase()} 文件`, 'success');
  };

  const toggleCanvasMask = async (el: CanvasElement) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (clipElementId === el.id) {
      // Turn off: remove clipPath from all non-border objects
      canvas.getObjects().forEach(obj => {
        if ((obj as any)._customId !== el.id) {
          obj.clipPath = undefined;
          obj.setCoords();
        }
      });
      canvas.clipPath = undefined;
      setClipElementId(null);
      clipPathRef.current = null;
      canvas.renderAll();
      showToast('已取消画布裁剪', 'success');
    } else {
      try {
        // Find the clipSvg from preset data by matching element name
        const { presetElements } = await import('./data/presetElements');
        const foundPreset = presetElements.find(p => p.nameCn === el.name);
        const clipSvgStr = foundPreset?.clipSvg;

        let maskImg: any;
        if (clipSvgStr) {
          // Add explicit 200x200 dimensions and strip potential namespaces for valid vector parsing
          const clipSvgWithDims = clipSvgStr.replace('<svg ', '<svg width="200" height="200" ').replace(/ns\d+:/g, '');

          const { objects, options } = await loadSVGFromString(clipSvgWithDims);
          if (!objects || objects.length === 0) throw new Error("Invalid clip mask SVG vector data");
          maskImg = util.groupSVGElements(objects, options);
        } else {
          maskImg = await el.fabricObj.clone();
        }

        // Align mask precisely with the border element's center.
        // Using getCenterPoint() and originX/Y: 'center' is the most robust way to align
        // Fabric objects regardless of their individual path extents or rotation.
        const srcObj = el.fabricObj;
        const center = srcObj.getCenterPoint();
        maskImg.set({
          left: center.x,
          top: center.y,
          scaleX: srcObj.scaleX,
          scaleY: srcObj.scaleY,
          angle: srcObj.angle || 0,
          originX: 'center',
          originY: 'center',
          absolutePositioned: true,
        });
        (maskImg as any)._targetId = el.id;

        clipPathRef.current = maskImg;
        setClipElementId(el.id);

        // Apply clipPath to every existing non-border object
        canvas.getObjects().forEach(obj => {
          if ((obj as any)._customId !== el.id) {
            obj.clipPath = maskImg;
            obj.setCoords();
          }
        });

        canvas.renderAll();
        showToast('已设为画布裁剪框', 'success');
      } catch (err) {
        console.error('Failed to create mask:', err);
        showToast('设置裁剪失败', 'error');
      }
    }
  };



  // Clear canvas
  const clearCanvas = async () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (canvasElements.length > 0) {
      const confirmed = await showConfirm('确定要清空当前画布吗？未保存的内容将丢失。');
      if (!confirmed) return;
    }

    canvas.clear();
    canvas.backgroundColor = 'transparent';
    canvas.renderAll();
    setCanvasElements([]);
    setSelectedElement(null);
    setHasElements(false);
    setClipElementId(null);
    clipPathRef.current = null;
    showToast('画布已清空', 'success');
  };

  // Save current design to localStorage
  const saveDesign = async () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || canvasElements.length === 0) {
      showToast('画布为空，无法保存', 'error');
      return;
    }

    const name = await showPrompt('请输入设计名称：', `设计 ${new Date().toLocaleDateString()}`);
    if (!name) return;

    const state = serializeCanvas();
    const newDesign: SavedDesign = {
      id: uuidv4(),
      name,
      createdAt: Date.now(),
      data: state?.canvasData
    };

    const updated = [newDesign, ...savedDesigns];
    setSavedDesigns(updated);
    localStorage.setItem('metalforge-designs', JSON.stringify(updated));
    showToast('设计已成功永久保存到列表 💾', 'success');
  };

  // Load a design from local storage
  const loadDesign = async (design: SavedDesign) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    try {
      // Prompt if current canvas is not empty
      if (canvasElements.length > 0) {
        const confirmed = await showConfirm('加载设计将覆盖当前画布，是否继续？', '警告');
        if (!confirmed) return;
      }

      await restoreState(design);
      showToast('设计加载成功', 'success');
      setShowSaveList(false);
    } catch (err) {
      console.error(err);
      showToast('加载设计失败，数据可能已损坏', 'error');
    }
  };

  // Handle file selection from local device
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileExt = file.name.split('.').pop()?.toLowerCase();

    if (fileExt === 'json') {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const content = event.target?.result as string;
          const json = JSON.parse(content);

          // Check if it's our SavedDesign format or raw fabric JSON
          const designToLoad: SavedDesign = json.data && json.id ? json : {
            id: uuidv4(),
            name: file.name.replace('.json', ''),
            createdAt: Date.now(),
            data: json
          };

          await loadDesign(designToLoad);
          showToast('成功加载 JSON 设计文件', 'success');
        } catch (err) {
          console.error('Failed to parse JSON:', err);
          showToast('解析 JSON 文件失败', 'error');
        }
      };
      reader.readAsText(file);
    } else if (fileExt === 'svg') {
      const url = URL.createObjectURL(file);
      await loadExternalSVG(url);
      URL.revokeObjectURL(url);
    } else {
      showToast('只支持 .svg 或 .json 格式的文件', 'error');
    }

    // Clear input to allow uploading the same file again
    e.target.value = '';
  };

  const deleteSavedDesign = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = await showConfirm('确定要永久删除这个设计吗？');
    if (!confirmed) return;
    const updated = savedDesigns.filter(d => d.id !== id);
    setSavedDesigns(updated);
    localStorage.setItem('metalforge-designs', JSON.stringify(updated));
    showToast('已删除', 'success');
  };

  // Load SVG file (from URL or blob) and parse individual layers
  const loadExternalSVG = async (url: string = '/metalforge-design.svg') => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    try {
      showToast('正在解析外部设计...', 'success');
      // Use Fabric's SVG parser to get individual objects
      const { objects } = await loadSVGFromURL(url);

      const newElements: CanvasElement[] = [];

      objects.forEach((obj, idx) => {
        if (!obj) return;

        // Spread them out slightly
        obj.set({
          left: (obj.left || 0) + (idx * 10),
          top: (obj.top || 0) + (idx * 10),
          cornerColor: '#ff8c42',
          cornerStrokeColor: '#ff8c42',
          borderColor: '#ff8c42',
          cornerSize: 10,
          transparentCorners: false,
          cornerStyle: 'circle',
          borderScaleFactor: 2,
        });

        // Add custom metadata
        const id = uuidv4();
        const name = `图层 ${idx + 1} (${obj.type})`;
        (obj as any)._customId = id;
        (obj as any)._customName = name;

        canvas.add(obj);

        newElements.push({
          id,
          name,
          fabricObj: obj
        });
      });

      setCanvasElements(prev => [...prev, ...newElements]);
      setHasElements(true);
      canvas.renderAll();

      showToast('已成功解析 SVG 为多个独立图层', 'success');
    } catch (err) {
      console.error('Failed to load external SVG:', err);
      showToast('加载外部设计失败', 'error');
    }
  };

  // Filter and sort elements by category and favorites
  const filteredElements = (() => {
    const base = activeCategory === 'all'
      ? presetElements
      : presetElements.filter(el => el.category === activeCategory);

    // Sort so favorites are first
    return [...base].sort((a, b) => {
      const aFav = favorites.includes(a.id);
      const bFav = favorites.includes(b.id);
      if (aFav && !bFav) return -1;
      if (!aFav && bFav) return 1;
      return 0;
    });
  })();

  const toggleFavorite = (e: React.MouseEvent, elementId: string) => {
    e.stopPropagation();
    const newFavs = favorites.includes(elementId)
      ? favorites.filter(id => id !== elementId)
      : [...favorites, elementId];

    setFavorites(newFavs);
    localStorage.setItem('metalforge-favorites', JSON.stringify(newFavs));
    showToast(favorites.includes(elementId) ? '已取消置顶' : '已设为置顶', 'success');
  };

  // Keyboard shortcuts (Arrow keys for moving, Delete for removing)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid triggering when typing in inputs/textareas
      const activeEl = document.activeElement;
      if (activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA' || (activeEl as HTMLElement)?.isContentEditable) {
        return;
      }

      const canvas = fabricCanvasRef.current;
      const activeObj = canvas?.getActiveObject();
      if (!activeObj) return;

      // Handle Delete/Backspace
      if (e.key === 'Delete' || e.key === 'Backspace') {
        // If it's a textbox in editing mode, let the browser handle it
        if ((activeObj as any).isEditing) return;
        deleteSelected();
      }
      // Handle Ctrl+D Duplicate
      else if (e.ctrlKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        duplicateSelected();
      }
      // Handle Arrow keys for panning
      else if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        let moved = false;

        switch (e.key) {
          case 'ArrowLeft':
            activeObj.set('left', (activeObj.left || 0) - step);
            moved = true;
            break;
          case 'ArrowRight':
            activeObj.set('left', (activeObj.left || 0) + step);
            moved = true;
            break;
          case 'ArrowUp':
            activeObj.set('top', (activeObj.top || 0) - step);
            moved = true;
            break;
          case 'ArrowDown':
            activeObj.set('top', (activeObj.top || 0) + step);
            moved = true;
            break;
        }

        if (moved) {
          activeObj.setCoords();
          canvas?.renderAll();
          // Trigger property sync and autosave via the existing canvas events
          canvas?.fire('object:modified', { target: activeObj });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedElement]);

  return (
    <div className="app-layout">
      {/* ===== Header ===== */}
      <header className="app-header" id="app-header">
        <div className="app-logo">
          <div className="logo-icon">⚡</div>
          <span className="logo-text">MetalForge Studio</span>
          <span className="logo-badge">Beta</span>
        </div>



        <div className="header-actions">
          <button className="btn btn-ghost" onClick={() => { setGalleryTab('featured'); setShowSaveList(true); }} id="btn-showcase-gallery">
            🌍 作品库
          </button>

          <input
            type="file"
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleFileUpload}
            accept=".svg,.json"
          />
          <button className="btn btn-ghost" onClick={() => fileInputRef.current?.click()} id="btn-load-external" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
            🎨 加载外部设计
          </button>

          <button className="btn btn-ghost" onClick={saveDesign} id="btn-save">
            💾 保存
          </button>
          <button className="btn btn-ghost" onClick={clearCanvas} id="btn-clear">
            🗑️ 清空
          </button>
          <button className="btn btn-primary" onClick={() => setShowExport(true)} id="btn-export">
            📥 导出
          </button>
        </div>
      </header>

      {/* ===== Main Area ===== */}
      <div className="main-content">
        {/* ===== Left Sidebar ===== */}
        <aside className="sidebar" id="sidebar">


          <div className="sidebar-tabs">
            <button
              className={`sidebar-tab ${activeTab === 'preset' ? 'active' : ''}`}
              onClick={() => setActiveTab('preset')}
              id="tab-preset"
            >
              ✦ 预设元素
            </button>
            <button
              className={`sidebar-tab ${activeTab === 'ai' ? 'active' : ''}`}
              onClick={() => setActiveTab('ai')}
              id="tab-ai"
            >
              🤖 AI 生成
            </button>
            <button
              className={`sidebar-tab ${activeTab === 'text' ? 'active' : ''}`}
              onClick={() => setActiveTab('text')}
              id="tab-text"
            >
              ✒ 文字
            </button>
            <button
              className={`sidebar-tab ${activeTab === 'brush' ? 'active' : ''}`}
              onClick={() => setActiveTab('brush')}
              id="tab-brush"
            >
              🖌️ 画笔
            </button>
          </div>

          <div className="sidebar-content">
            {activeTab === 'preset' ? (
              <div className="animate-fade-in">
                {/* Category Filter */}
                <div className="size-presets" style={{ marginBottom: '16px' }}>
                  {elementCategories.map(cat => (
                    <button
                      key={cat.id}
                      className={`size-preset-btn ${activeCategory === cat.id ? 'active' : ''}`}
                      onClick={() => setActiveCategory(cat.id)}
                      id={`category-${cat.id}`}
                    >
                      {cat.icon} {cat.name}
                    </button>
                  ))}
                </div>

                {/* Global Material Selector */}
                <div style={{
                  padding: '8px 14px',
                  borderRadius: '12px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                  marginBottom: '16px',
                  whiteSpace: 'nowrap'
                }}>
                  <span style={{
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    verticalAlign: 'middle',
                    marginRight: '10px'
                  }}>质感</span>
                  {metalColors.slice(0, 4).map(mc => (
                    <button
                      key={mc.id}
                      onClick={() => setMetalColor(mc)}
                      title={mc.name}
                      id={`metal-color-${mc.id}`}
                      style={{
                        display: 'inline-block',
                        verticalAlign: 'middle',
                        background: mc.gradient,
                        width: '22px',
                        height: '22px',
                        borderRadius: '5px',
                        border: '2px solid',
                        borderColor: metalColor.id === mc.id ? 'var(--accent-primary)' : 'rgba(0,0,0,0.15)',
                        cursor: 'pointer',
                        padding: 0,
                        marginRight: '6px',
                        outline: metalColor.id === mc.id ? '2px solid var(--accent-primary)' : 'none',
                        outlineOffset: '1px',
                        transition: 'all 0.15s'
                      }}
                    />
                  ))}
                </div>

                {/* Element Grid */}
                <div className="element-grid">
                  {filteredElements.map(element => (
                    <div
                      key={element.id}
                      className={`element-card ${favorites.includes(element.id) ? 'is-fav' : ''}`}
                      onClick={() => addElementToCanvas(element)}
                      title={`点击添加 ${element.nameCn}`}
                      id={`preset-${element.id}`}
                    >
                      <button
                        className={`favorite-btn ${favorites.includes(element.id) ? 'active' : ''}`}
                        onClick={(e) => toggleFavorite(e, element.id)}
                        title={favorites.includes(element.id) ? "取消置顶" : "设为置顶"}
                      >
                        {favorites.includes(element.id) ? (
                          <>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}>
                              <path d="M12 20V4M5 11l7-7 7 7" />
                            </svg>
                            TOP
                          </>
                        ) : (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 20V4M5 11l7-7 7 7" />
                          </svg>
                        )}
                      </button>
                      {element.type === 'svg' ? (
                        element.svg ? (
                          <div
                            dangerouslySetInnerHTML={{ __html: element.svg }}
                            style={{ color: metalColor.color, width: '100%', height: '100%' }}
                          />
                        ) : element.svgUrl ? (
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              backgroundColor: metalColor.color,
                              WebkitMaskImage: `url(${element.svgUrl})`,
                              maskImage: `url(${element.svgUrl})`,
                              WebkitMaskRepeat: 'no-repeat',
                              maskRepeat: 'no-repeat',
                              WebkitMaskPosition: 'center',
                              maskPosition: 'center',
                              WebkitMaskSize: 'contain',
                              maskSize: 'contain',
                              transition: 'background-color 0.3s ease'
                            }}
                            title={element.nameCn}
                          />
                        ) : null
                      ) : element.type === 'png' && (element.thumbnailUrl || element.imageUrl) ? (
                        <img
                          src={element.thumbnailUrl || element.imageUrl}
                          alt={element.nameCn}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : null}
                      <div className="element-name">{element.nameCn}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : activeTab === 'ai' ? (
              <div className="ai-section animate-fade-in">
                <div className="section-header">
                  <span className="section-icon">✨</span>
                  <h3>AI 元素生成</h3>
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '16px', lineHeight: 1.5 }}>
                  输入任何描述，AI 将为你生成金属风格的设计元素。例如：蜻蜓、凤凰、莲花...
                </p>

                <div className="ai-input-group">
                  <input
                    type="text"
                    className="ai-input"
                    placeholder="描述你想要的元素..."
                    value={aiPrompt}
                    onChange={e => setAiPrompt(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAiGenerate()}
                    id="ai-prompt-input"
                  />
                  <button
                    className="ai-generate-btn"
                    onClick={handleAiGenerate}
                    disabled={aiLoading || !aiPrompt.trim()}
                    id="ai-generate-btn"
                  >
                    {aiLoading ? '⏳' : '✨'} 生成
                  </button>
                </div>

                {aiLoading && (
                  <div className="ai-loading">
                    <div className="ai-loading-spinner" />
                    <span className="ai-loading-text">AI 正在创建 "{aiPrompt}"...</span>
                  </div>
                )}

                {aiResults.length > 0 && (
                  <div>
                    <div className="section-header" style={{ marginTop: '8px' }}>
                      <span className="section-icon">🎨</span>
                      <h3>生成结果</h3>
                    </div>
                    <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '12px' }}>
                      点击任意结果添加到画布
                    </p>
                    <div className="ai-results">
                      {aiResults.map((url, idx) => (
                        <div
                          key={idx}
                          className="ai-result-card"
                          onClick={() => addImageToCanvas(url, `${aiPrompt} #${idx + 1}`)}
                          id={`ai-result-${idx}`}
                        >
                          <img src={url} alt={`AI generated ${aiPrompt} variation ${idx + 1}`} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : activeTab === 'text' ? (
              <div className="ai-section animate-fade-in">
                <div className="section-header">
                  <span className="section-icon">✏️</span>
                  <h3>自定义文字</h3>
                </div>

                {/* Mode Toggle */}
                <div style={{
                  display: 'flex',
                  background: 'var(--bg-tertiary)',
                  borderRadius: '10px',
                  padding: '4px',
                  marginBottom: '16px',
                  border: '1px solid var(--border-subtle)',
                }}>
                  <button
                    style={{
                      flex: 1,
                      padding: '7px 8px',
                      border: 'none',
                      borderRadius: '7px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: !arcMode ? 'var(--bg-secondary)' : 'transparent',
                      color: !arcMode ? 'var(--accent-primary)' : 'var(--text-tertiary)',
                      boxShadow: !arcMode ? 'var(--shadow-sm)' : 'none',
                    }}
                    onClick={() => setArcMode(false)}
                    id="text-mode-normal"
                  >
                    ✒ 普通文字
                  </button>
                  <button
                    style={{
                      flex: 1,
                      padding: '7px 8px',
                      border: 'none',
                      borderRadius: '7px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      background: arcMode ? 'var(--bg-secondary)' : 'transparent',
                      color: arcMode ? 'var(--accent-primary)' : 'var(--text-tertiary)',
                      boxShadow: arcMode ? 'var(--shadow-sm)' : 'none',
                    }}
                    onClick={() => setArcMode(true)}
                    id="text-mode-arc"
                  >
                    ⭕ 圆弧艺术字
                  </button>
                </div>

                {/* Text input */}
                <div style={{ marginBottom: '12px' }}>
                  <div className="panel-section-title">文字内容</div>
                  <textarea
                    className="ai-input"
                    placeholder="输入你的文字..."
                    value={textInput}
                    onChange={e => {
                      const val = e.target.value;
                      setTextInput(val);
                      if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                        refreshArcTextObject(selectedElement.fabricObj, { text: val });
                      }
                    }}
                    rows={2}
                    style={{ resize: 'vertical', minHeight: '50px', fontFamily: 'inherit' }}
                    id="text-input"
                  />
                </div>

                {/* Font family */}
                <div style={{ marginBottom: '12px' }}>
                  <div className="panel-section-title">字体</div>
                  <select
                    className="ai-input"
                    value={textFontFamily}
                    onChange={e => {
                      const val = e.target.value;
                      setTextFontFamily(val);
                      if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                        refreshArcTextObject(selectedElement.fabricObj, { fontFamily: val });
                      }
                    }}
                    id="text-font-family"
                    style={{ cursor: 'pointer' }}
                  >
                    <option value="Arial">Arial</option>
                    <option value="Montserrat">Montserrat (现代)</option>
                    <option value="Playfair Display">Playfair Display (优雅)</option>
                    <option value="Dancing Script">Dancing Script (手写)</option>
                    <option value="Pacifico">Pacifico (复古手写)</option>
                    <option value="Permanent Marker">Permanent Marker (涂鸦)</option>
                    <option value="Bebas Neue">Bebas Neue (粗体)</option>
                    <option value="Righteous">Righteous (艺术)</option>
                    <option value="Lobster">Lobster (艺术手写)</option>
                    <option value="Georgia">Georgia</option>
                    <option value="Times New Roman">Times New Roman</option>
                    <option value="Courier New">Courier New</option>
                    <option value="Verdana">Verdana</option>
                    <option value="Impact">Impact</option>
                    <option value="Comic Sans MS">Comic Sans MS</option>
                    <option value="Microsoft YaHei">微软雅黑</option>
                    <option value="SimSun">宋体</option>
                    <option value="SimHei">黑体</option>
                    <option value="KaiTi">楷体</option>
                  </select>
                </div>

                {/* Font size */}
                <div style={{ marginBottom: '12px' }}>
                  <div className="panel-section-title">字号</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="range"
                      className="panel-slider"
                      min="12"
                      max="72"
                      value={textFontSize}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setTextFontSize(val);
                        if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                          refreshArcTextObject(selectedElement.fabricObj, { fontSize: val });
                        }
                      }}
                      id="text-font-size-slider"
                    />
                    <input
                      type="number"
                      className="panel-input"
                      style={{ width: '55px', flex: 'none' }}
                      min={8}
                      max={200}
                      value={textFontSize}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setTextFontSize(val);
                        if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                          refreshArcTextObject(selectedElement.fabricObj, { fontSize: val });
                        }
                      }}
                      id="text-font-size"
                    />
                  </div>
                </div>

                {/* Style toggles */}
                <div style={{ marginBottom: '12px' }}>
                  <div className="panel-section-title">样式</div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      className={`btn btn-ghost ${textBold ? 'active' : ''}`}
                      style={{ fontWeight: 'bold', minWidth: '36px', padding: '6px', background: textBold ? 'var(--accent-primary-dim)' : undefined }}
                      onClick={() => {
                        const val = !textBold;
                        setTextBold(val);
                        if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                          refreshArcTextObject(selectedElement.fabricObj, { bold: val });
                        }
                      }}
                      id="text-bold"
                      title="加粗"
                    >
                      B
                    </button>
                    <button
                      className={`btn btn-ghost ${textItalic ? 'active' : ''}`}
                      style={{ fontStyle: 'italic', minWidth: '36px', padding: '6px', background: textItalic ? 'var(--accent-primary-dim)' : undefined }}
                      onClick={() => {
                        const val = !textItalic;
                        setTextItalic(val);
                        if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                          refreshArcTextObject(selectedElement.fabricObj, { italic: val });
                        }
                      }}
                      id="text-italic"
                      title="斜体"
                    >
                      I
                    </button>
                  </div>
                </div>

                {/* Arc-specific controls */}
                {arcMode && (
                  <div style={{
                    background: 'linear-gradient(135deg, rgba(255,140,66,0.08), rgba(255,107,53,0.05))',
                    border: '1px solid var(--border-accent)',
                    borderRadius: '10px',
                    padding: '14px',
                    marginBottom: '14px',
                  }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-primary)', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                      ⭕ 圆弧参数
                    </div>

                    {/* Arc radius */}
                    <div style={{ marginBottom: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>圆弧半径</span>
                        <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{arcRadius}px</span>
                      </div>
                      <input
                        type="range"
                        className="panel-slider"
                        min="40"
                        max="200"
                        value={arcRadius}
                        onChange={e => {
                          const val = Number(e.target.value);
                          setArcRadius(val);
                          if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                            refreshArcTextObject(selectedElement.fabricObj, { radius: val });
                          }
                        }}
                        id="arc-radius-slider"
                        style={{ width: '100%' }}
                      />
                    </div>

                    {/* Letter spacing */}
                    <div style={{ marginBottom: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>字符间距</span>
                        <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{arcSpacing.toFixed(1)}x</span>
                      </div>
                      <input
                        type="range"
                        className="panel-slider"
                        min="0.6"
                        max="2.5"
                        step="0.05"
                        value={arcSpacing}
                        onChange={e => {
                          const val = Number(e.target.value);
                          setArcSpacing(val);
                          if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                            refreshArcTextObject(selectedElement.fabricObj, { spacing: val });
                          }
                        }}
                        id="arc-spacing-slider"
                        style={{ width: '100%' }}
                      />
                    </div>

                    {/* Position: top arc or bottom arc */}
                    <div style={{ marginBottom: '10px' }}>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>文字排列方向</div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          style={{
                            flex: 1, padding: '6px 4px', fontSize: '11px', fontWeight: 600,
                            border: '1px solid', borderRadius: '6px', cursor: 'pointer',
                            transition: 'all 0.15s',
                            borderColor: arcPosition === 'top' ? 'var(--accent-primary)' : 'var(--border-default)',
                            background: arcPosition === 'top' ? 'var(--accent-primary-dim)' : 'var(--bg-tertiary)',
                            color: arcPosition === 'top' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                          }}
                          onClick={() => {
                            setArcPosition('top');
                            if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                              refreshArcTextObject(selectedElement.fabricObj, { position: 'top' });
                            }
                          }}
                          id="arc-pos-top"
                        >
                          ⌒ 圆弧上方
                        </button>
                        <button
                          style={{
                            flex: 1, padding: '6px 4px', fontSize: '11px', fontWeight: 600,
                            border: '1px solid', borderRadius: '6px', cursor: 'pointer',
                            transition: 'all 0.15s',
                            borderColor: arcPosition === 'bottom' ? 'var(--accent-primary)' : 'var(--border-default)',
                            background: arcPosition === 'bottom' ? 'var(--accent-primary-dim)' : 'var(--bg-tertiary)',
                            color: arcPosition === 'bottom' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                          }}
                          onClick={() => {
                            setArcPosition('bottom');
                            if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                              refreshArcTextObject(selectedElement.fabricObj, { position: 'bottom' });
                            }
                          }}
                          id="arc-pos-bottom"
                        >
                          ⌣ 圆弧下方
                        </button>
                      </div>
                    </div>

                    {/* Start angle */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>起始角度</span>
                        <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{arcStartAngle}°</span>
                      </div>
                      <input
                        type="range"
                        className="panel-slider"
                        min="-180"
                        max="180"
                        value={arcStartAngle}
                        onChange={e => {
                          const val = Number(e.target.value);
                          setArcStartAngle(val);
                          if (selectedElement && (selectedElement.fabricObj as any)._isArcText) {
                            refreshArcTextObject(selectedElement.fabricObj, { startAngle: val });
                          }
                        }}
                        id="arc-start-angle-slider"
                        style={{ width: '100%' }}
                      />
                    </div>
                  </div>
                )}

                {/* Preview */}
                <div style={{
                  padding: arcMode ? '8px' : '16px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-default)',
                  background: 'var(--bg-secondary)',
                  marginBottom: '16px',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {arcMode ? (
                    // SVG arc text preview
                    (() => {
                      const previewR = Math.min(arcRadius, 80);
                      const size = previewR * 2 + textFontSize * 2 + 10;
                      const cx = size / 2;
                      const cy = size / 2;
                      const isBot = arcPosition === 'bottom';
                      const text = textInput || 'PREVIEW';
                      const pathId = 'arc-preview-path';
                      const pathD = isBot
                        ? `M ${cx - previewR} ${cy} A ${previewR} ${previewR} 0 0 0 ${cx + previewR} ${cy}`
                        : `M ${cx - previewR} ${cy} A ${previewR} ${previewR} 0 0 1 ${cx + previewR} ${cy}`;
                      const svgFontSize = Math.min(textFontSize, 18);
                      return (
                        <svg width={Math.min(size, 260)} height={Math.min(size / 2 + svgFontSize * 2, 110)}
                          viewBox={`0 0 ${size} ${size / 2 + svgFontSize * 2}`}
                          style={{ overflow: 'visible' }}>
                          <defs>
                            <path id={pathId} d={pathD} />
                          </defs>
                          <text
                            fontFamily={textFontFamily}
                            fontSize={svgFontSize}
                            fontWeight={textBold ? 'bold' : 'normal'}
                            fontStyle={textItalic ? 'italic' : 'normal'}
                            fill={metalColor.color}
                            textAnchor="middle"
                          >
                            <textPath href={`#${pathId}`} startOffset="50%">
                              {text}
                            </textPath>
                          </text>
                        </svg>
                      );
                    })()
                  ) : (
                    <span style={{
                      fontSize: `${Math.min(textFontSize, 40)}px`,
                      fontFamily: textFontFamily,
                      fontWeight: textBold ? 'bold' : 'normal',
                      fontStyle: textItalic ? 'italic' : 'normal',
                      color: metalColor.color,
                      wordBreak: 'break-all',
                    }}>
                      {textInput || '预览'}
                    </span>
                  )}
                </div>

                {/* Add button */}
                <button
                  className="ai-generate-btn"
                  onClick={addTextToCanvas}
                  disabled={!textInput.trim()}
                  style={{ width: '100%' }}
                  id="add-text-btn"
                >
                  {arcMode ? '⭕ 添加圆弧艺术字' : '✒ 添加到画布'}
                </button>

                {/* Quick presets */}
                <div style={{ marginTop: '16px' }}>
                  <div className="panel-section-title">快速文字</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {(arcMode
                      ? ['MADE WITH LOVE', 'MetalForge', 'SINCE 2024', 'HANDCRAFTED', '匠心工艺', '限量版']
                      : ['欢迎光临', 'Welcome', '家', 'LOVE', '福', '❤']
                    ).map(t => (
                      <button
                        key={t}
                        className="size-preset-btn"
                        onClick={() => setTextInput(t)}
                        style={{ fontSize: '11px' }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : activeTab === 'brush' ? (
              <div className="ai-section animate-fade-in">
                <div className="section-header">
                  <span className="section-icon">🖌️</span>
                  <h3>毛笔画笔</h3>
                </div>

                {/* Drawing mode toggle */}
                <button
                  className={`ai-generate-btn ${isDrawing ? 'drawing-active' : ''}`}
                  onClick={() => {
                    const canvas = fabricCanvasRef.current;
                    if (!canvas) return;
                    const newState = !isDrawing;
                    setIsDrawing(newState);
                    canvas.isDrawingMode = newState;
                    if (newState) {
                      const brush = new PencilBrush(canvas);
                      brush.color = brushColor;
                      brush.width = brushSize;
                      (brush as any).opacity = brushOpacity;
                      brush.strokeLineCap = 'round';
                      brush.strokeLineJoin = 'round';
                      canvas.freeDrawingBrush = brush;
                      showToast('画笔已开启，在画布上自由绘制', 'success');
                    } else {
                      showToast('画笔已关闭', 'success');
                    }
                  }}
                  style={{ width: '100%', marginBottom: '16px', background: isDrawing ? 'linear-gradient(135deg, #e74c3c, #c0392b)' : undefined }}
                  id="brush-toggle"
                >
                  {isDrawing ? '🛑 停止绘画' : '🖌️ 开始绘画'}
                </button>

                {isDrawing && (
                  <div style={{ padding: '8px 12px', background: 'rgba(231,76,60,0.1)', border: '1px solid rgba(231,76,60,0.3)', borderRadius: '8px', marginBottom: '16px', fontSize: '11px', color: '#e74c3c', textAlign: 'center' }}>
                    ✨ 画笔模式已激活 — 在画布上按住鼠标拖动绘制
                  </div>
                )}

                {/* Brush Size */}
                <div style={{ marginBottom: '14px' }}>
                  <div className="panel-section-title">笔刷粗细</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="range"
                      className="panel-slider"
                      min="1"
                      max="40"
                      value={brushSize}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setBrushSize(val);
                        const canvas = fabricCanvasRef.current;
                        if (canvas?.freeDrawingBrush) {
                          canvas.freeDrawingBrush.width = val;
                        }
                      }}
                      id="brush-size-slider"
                    />
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)', minWidth: '35px', textAlign: 'right' }}>{brushSize}px</span>
                  </div>
                  {/* Visual preview of brush size */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px', marginTop: '8px', background: 'var(--bg-tertiary)', borderRadius: '8px' }}>
                    <div style={{ width: `${Math.min(brushSize, 40)}px`, height: `${Math.min(brushSize, 40)}px`, borderRadius: '50%', background: brushColor, opacity: brushOpacity, transition: 'all 0.2s' }} />
                  </div>
                </div>

                {/* Brush Opacity */}
                <div style={{ marginBottom: '14px' }}>
                  <div className="panel-section-title">透明度</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="range"
                      className="panel-slider"
                      min="10"
                      max="100"
                      value={Math.round(brushOpacity * 100)}
                      onChange={e => {
                        const val = Number(e.target.value) / 100;
                        setBrushOpacity(val);
                        const canvas = fabricCanvasRef.current;
                        if (canvas?.freeDrawingBrush) {
                          (canvas.freeDrawingBrush as any).opacity = val;
                        }
                      }}
                      id="brush-opacity-slider"
                    />
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)', minWidth: '35px', textAlign: 'right' }}>{Math.round(brushOpacity * 100)}%</span>
                  </div>
                </div>

                {/* Metal Color Palette */}
                <div style={{ marginBottom: '14px' }}>
                  <div className="panel-section-title">金属色</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
                    {metalColors.map(mc => (
                      <button
                        key={mc.id}
                        onClick={() => {
                          setBrushColor(mc.color);
                          const canvas = fabricCanvasRef.current;
                          if (canvas?.freeDrawingBrush) {
                            canvas.freeDrawingBrush.color = mc.color;
                          }
                        }}
                        title={mc.name}
                        style={{
                          width: '28px', height: '28px', borderRadius: '6px', border: '2px solid',
                          borderColor: brushColor === mc.color ? 'var(--accent-primary)' : 'rgba(0,0,0,0.1)',
                          background: mc.gradient, cursor: 'pointer', padding: 0,
                          outline: brushColor === mc.color ? '2px solid var(--accent-primary)' : 'none',
                          outlineOffset: '1px', transition: 'all 0.15s'
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Extra Colors */}
                <div style={{ marginBottom: '14px' }}>
                  <div className="panel-section-title">更多颜色</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
                    {[
                      { name: '朱砂红', color: '#c0392b' },
                      { name: '靛青', color: '#2c3e50' },
                      { name: '墨绿', color: '#1a5c3a' },
                      { name: '藏蓝', color: '#1a3a5c' },
                      { name: '紫檀', color: '#5b2c6f' },
                      { name: '赭石', color: '#8b5a2b' },
                    ].map(c => (
                      <button
                        key={c.color}
                        onClick={() => {
                          setBrushColor(c.color);
                          const canvas = fabricCanvasRef.current;
                          if (canvas?.freeDrawingBrush) {
                            canvas.freeDrawingBrush.color = c.color;
                          }
                        }}
                        title={c.name}
                        style={{
                          width: '28px', height: '28px', borderRadius: '6px', border: '2px solid',
                          borderColor: brushColor === c.color ? 'var(--accent-primary)' : 'rgba(0,0,0,0.1)',
                          background: c.color, cursor: 'pointer', padding: 0,
                          outline: brushColor === c.color ? '2px solid var(--accent-primary)' : 'none',
                          outlineOffset: '1px', transition: 'all 0.15s'
                        }}
                      />
                    ))}
                  </div>
                  {/* Custom color picker */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="color"
                      value={brushColor}
                      onChange={e => {
                        setBrushColor(e.target.value);
                        const canvas = fabricCanvasRef.current;
                        if (canvas?.freeDrawingBrush) {
                          canvas.freeDrawingBrush.color = e.target.value;
                        }
                      }}
                      style={{ width: '32px', height: '32px', border: 'none', borderRadius: '6px', cursor: 'pointer', padding: 0 }}
                      id="brush-color-picker"
                    />
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>自定义颜色</span>
                  </div>
                </div>

                {/* Quick brush presets */}
                <div>
                  <div className="panel-section-title">快速笔触</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {[
                      { name: '细笔', size: 2, icon: '✏️' },
                      { name: '中笔', size: 6, icon: '🖊️' },
                      { name: '粗笔', size: 14, icon: '🖌️' },
                      { name: '大号毛笔', size: 28, icon: '🪶' },
                    ].map(preset => (
                      <button
                        key={preset.name}
                        className={`size-preset-btn ${brushSize === preset.size ? 'active' : ''}`}
                        onClick={() => {
                          setBrushSize(preset.size);
                          const canvas = fabricCanvasRef.current;
                          if (canvas?.freeDrawingBrush) {
                            canvas.freeDrawingBrush.width = preset.size;
                          }
                        }}
                        style={{ fontSize: '11px' }}
                      >
                        {preset.icon} {preset.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </aside>

        {/* ===== Canvas Area ===== */}
        <div className="canvas-area" id="canvas-area">
          {/* Toolbar */}
          <div className="canvas-toolbar" id="canvas-toolbar">
            <div className="toolbar-group">
              <button
                className="btn-icon"
                onClick={deleteSelected}
                disabled={!selectedElement && !isMultiSelection && !isGroupSelection}
                data-tooltip="删除"
                title="删除"
                id="toolbar-delete"
                style={{ opacity: (selectedElement || isMultiSelection || isGroupSelection) ? 1 : 0.3 }}
              >
                🗑️
              </button>
              <button
                className="btn-icon"
                onClick={duplicateSelected}
                disabled={!selectedElement && !isMultiSelection && !isGroupSelection}
                data-tooltip="复制"
                title="复制"
                id="toolbar-duplicate"
                style={{ opacity: (selectedElement || isMultiSelection || isGroupSelection) ? 1 : 0.3 }}
              >
                📋
              </button>
              <div className="toolbar-divider" style={{ width: '1px', height: '20px', background: 'var(--border-color)', margin: '0 8px' }} />
              <button
                className="btn-icon"
                onClick={flipHorizontal}
                disabled={!selectedElement && !isMultiSelection && !isGroupSelection}
                data-tooltip="水平翻转"
                title="水平翻转"
                style={{ opacity: (selectedElement || isMultiSelection || isGroupSelection) ? 1 : 0.3 }}
              >
                ↔️
              </button>
              <button
                className="btn-icon"
                onClick={flipVertical}
                disabled={!selectedElement && !isMultiSelection && !isGroupSelection}
                data-tooltip="垂直翻转"
                title="垂直翻转"
                style={{ opacity: (selectedElement || isMultiSelection || isGroupSelection) ? 1 : 0.3 }}
              >
                ↕️
              </button>
              {(isMultiSelection || isGroupSelection) && <div className="toolbar-divider" style={{ width: '1px', height: '20px', background: 'var(--border-color)', margin: '0 8px' }} />}
              {isMultiSelection && (
                <button
                  className="btn-icon"
                  onClick={groupElements}
                  data-tooltip="编组"
                  title="编组"
                >
                  🔗
                </button>
              )}
              {isGroupSelection && (
                <button
                  className="btn-icon"
                  onClick={ungroupElements}
                  data-tooltip="解散编组"
                  title="解散编组"
                >
                  🪓
                </button>
              )}
            </div>

            <div className="toolbar-divider" />

            <div className="toolbar-group">
              <button
                className="btn-icon"
                onClick={bringForward}
                disabled={!selectedElement}
                data-tooltip="上移一层"
                title="上移一层"
                id="toolbar-bring-forward"
                style={{ opacity: selectedElement ? 1 : 0.3 }}
              >
                ⬆️
              </button>
              <button
                className="btn-icon"
                onClick={sendBackward}
                disabled={!selectedElement}
                data-tooltip="下移一层"
                title="下移一层"
                id="toolbar-send-backward"
                style={{ opacity: selectedElement ? 1 : 0.3 }}
              >
                ⬇️
              </button>
            </div>

            <div className="toolbar-divider" />

            <div className="toolbar-group">
              <span className="toolbar-label">金属材质</span>
              <span style={{
                display: 'inline-block',
                width: '20px',
                height: '20px',
                borderRadius: '4px',
                background: metalColor.gradient,
                border: '1px solid var(--border-default)',
              }} />
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{metalColor.name}</span>
            </div>

            <div style={{ flex: 1 }} />

            <div className="toolbar-group">
              <span className="toolbar-label">自动保存</span>
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: '4px' }}>
                {lastAutoSave ? `上次更新: ${lastAutoSave}` : '工作中...'}
              </span>
            </div>

            <div className="toolbar-separator" />

            <div className="toolbar-group">
              <span className="toolbar-label">画布</span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {canvasElements.length} 个元素
              </span>
            </div>
          </div>

          {/* Canvas */}
          <div
            className="viewport-container"
            ref={containerRef}
            style={{
              background: 'transparent',
            }}
            id="canvas-container"
          >
            <div className="canvas-grid-bg" />
            <canvas ref={canvasRef} id="fabric-canvas" />

            {/* Empty state overlay */}
            <div className={`empty-canvas-overlay ${hasElements ? 'hidden' : ''}`}>
              <div className="empty-canvas-icon">⚙️</div>
              <div className="empty-canvas-title">从左侧选择元素开始设计</div>
              <div className="empty-canvas-subtitle">
                点击预设元素或使用 AI 生成，然后自由组合
              </div>
            </div>

            {/* Canvas controls */}
            <div className="zoom-controls" id="canvas-controls">
              <button
                className={`btn-icon ${isHandMode ? 'active' : ''}`}
                onClick={() => {
                  const newMode = !isHandMode;
                  setIsHandMode(newMode);
                  isHandModeRef.current = newMode;
                  if (fabricCanvasRef.current) {
                    fabricCanvasRef.current.defaultCursor = newMode ? 'grab' : 'default';
                  }
                }}
                title="平移工具 (Hand Tool)"
                id="btn-hand"
              >
                ✋
              </button>
              <div className="toolbar-divider" style={{ height: '16px', margin: '0 4px' }} />
              <button className="btn-icon" onClick={() => handleZoom(-10)} title="缩小">➖</button>
              <span className="zoom-label">{zoom}%</span>
              <button className="btn-icon" onClick={() => handleZoom(10)} title="放大">➕</button>
              <button className="btn-icon" onClick={() => {
                setZoom(100);
                if (fabricCanvasRef.current) {
                  fabricCanvasRef.current.setViewportTransform([1, 0, 0, 1, 0, 0]);
                  fabricCanvasRef.current.renderAll();
                }
              }} title="重置视图">
                🔄
              </button>
            </div>
          </div>
        </div>

        {/* ===== Right Properties Panel ===== */}
        <aside className="properties-panel" id="properties-panel">
          {/* Layer list */}
          {canvasElements.length > 0 && (
            <div className="panel-section" style={{ borderBottom: '2px solid var(--border-strong)', background: 'var(--bg-tertiary)' }}>
              <div className="panel-section-title">图层 ({canvasElements.length})</div>
              <div
                className="layer-list"
                style={{ maxHeight: '380px', overflowY: 'auto' }}
                onDragOver={handleLayerDragOver}
              >
                {[...canvasElements].reverse().map((el, displayIndex, arr) => (
                  <div
                    key={el.id}
                    className={`layer-item ${selectedElement?.id === el.id ? 'selected' : ''} ${draggedIdx === displayIndex ? 'dragging' : ''}`}
                    draggable
                    onDragStart={(e) => handleLayerDragStart(e, displayIndex)}
                    onDragOver={handleLayerDragOver}
                    onDrop={(e) => handleLayerDrop(e, displayIndex)}
                    onClick={() => {
                      const canvas = fabricCanvasRef.current;
                      if (canvas) {

                        canvas.getObjects().forEach(obj => {
                          if (obj !== el.fabricObj) {
                            if (obj.evented !== false) {
                              obj.set('evented', false);
                              (obj as any)._eventedDisabledByPanel = true;
                            }
                          }
                        });
                        canvas.setActiveObject(el.fabricObj);
                        canvas.renderAll();
                        setSelectedElement(el);
                        updateSelectedProps(el.fabricObj);
                      }
                    }}
                    id={`layer-${el.id.slice(0, 8)}`}
                  >
                    {el.thumbnailUrl ? (
                      <img src={el.thumbnailUrl} className="layer-item-thumbnail" alt={el.name} title={el.name} />
                    ) : (
                      <span className="layer-item-name" title={el.name}>{el.name}</span>
                    )}
                    <div className="layer-item-actions">
                      <button
                        className="btn-icon"
                        style={{ width: '20px', height: '20px', fontSize: '14px', zIndex: 10, opacity: displayIndex === 0 ? 0.3 : 1 }}
                        onClick={(e) => displayIndex !== 0 && moveLayer(e, el, 'up')}
                        title="上移"
                      >
                        ↑
                      </button>
                      <button
                        className="btn-icon"
                        style={{ width: '20px', height: '20px', fontSize: '14px', zIndex: 10, opacity: displayIndex === arr.length - 1 ? 0.3 : 1 }}
                        onClick={(e) => displayIndex !== arr.length - 1 && moveLayer(e, el, 'down')}
                        title="下移"
                      >
                        ↓
                      </button>
                      <div style={{ width: '1px', height: '12px', background: 'var(--border-subtle)', margin: '0 2px' }} />
                      <button
                        className="btn-icon"
                        style={{ width: '20px', height: '20px', fontSize: '12px', zIndex: 10 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          fabricCanvasRef.current?.setActiveObject(el.fabricObj);
                          duplicateSelected();
                        }}
                        title="复制"
                      >
                        📋
                      </button>
                      <button
                        className="btn-icon"
                        style={{ width: '20px', height: '20px', fontSize: '12px', zIndex: 10, color: '#f87171' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          fabricCanvasRef.current?.setActiveObject(el.fabricObj);
                          deleteSelected();
                        }}
                        title="删除"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedElement ? (
            <div className="animate-fade-in">
              {/* Element info */}
              <div className="panel-section">
                <div className="panel-section-title">选中元素</div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                  {selectedElement.name}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                  ID: {selectedElement.id.slice(0, 8)}
                </div>
              </div>

              {/* Position */}




              {/* Rotation */}
              <div className="panel-section">
                <div className="panel-section-title">旋转</div>
                <div className="panel-row">
                  <span className="panel-label">🔄</span>
                  <input
                    type="range"
                    className="panel-slider"
                    min="0"
                    max="360"
                    value={propAngle}
                    onChange={e => updateProperty('angle', Number(e.target.value))}
                    id="prop-angle-slider"
                  />
                  <input
                    type="number"
                    className="panel-input"
                    style={{ width: '50px', flex: 'none' }}
                    value={propAngle}
                    onChange={e => updateProperty('angle', Number(e.target.value))}
                    id="prop-angle"
                  />
                  <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>°</span>
                </div>
              </div>



              {/* Element Color - for SVG lines or text */}
              {selectedElement && ((selectedElement.fabricObj as any)._sourceType === 'svg' || (selectedElement.fabricObj as any)._isText) && (
                <div className="panel-section">
                  <div className="panel-section-title">元素质感</div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {metalColors.map(mc => (
                      <button
                        key={mc.id}
                        className={`material-color-option ${((selectedElement.fabricObj as any)._customColorId || metalColor.id) === mc.id ? 'active' : ''}`}
                        style={{
                          background: mc.gradient,
                          width: '24px',
                          height: '24px',
                          borderRadius: '4px',
                          border: '2px solid',
                          borderColor: ((selectedElement.fabricObj as any)._customColorId || metalColor.id) === mc.id ? 'var(--primary)' : 'transparent',
                          cursor: 'pointer',
                          padding: 0
                        }}
                        onClick={() => updateElementColor(mc)}
                        title={mc.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Text Properties — only for text elements */}
              {selectedElement && selectedElement.fabricObj instanceof Textbox && (
                <div className="panel-section">
                  <div className="panel-section-title">文字属性</div>
                  <div className="panel-row">
                    <span className="panel-label">字号</span>
                    <input
                      type="number"
                      className="panel-input"
                      min={8}
                      max={200}
                      value={Math.round((selectedElement.fabricObj as any).fontSize || 32)}
                      onChange={e => updateTextProperty('fontSize', Number(e.target.value))}
                      id="prop-font-size"
                    />
                  </div>
                  <div className="panel-row">
                    <span className="panel-label">字体</span>
                    <select
                      className="panel-input"
                      value={(selectedElement.fabricObj as any).fontFamily || 'Arial'}
                      onChange={e => updateTextProperty('fontFamily', e.target.value)}
                      id="prop-font-family"
                      style={{ cursor: 'pointer' }}
                    >
                      <option value="Arial">Arial</option>
                      <option value="Montserrat">Montserrat (现代)</option>
                      <option value="Playfair Display">Playfair Display (优雅)</option>
                      <option value="Dancing Script">Dancing Script (手写)</option>
                      <option value="Pacifico">Pacifico (复古手写)</option>
                      <option value="Permanent Marker">Permanent Marker (涂鸦)</option>
                      <option value="Bebas Neue">Bebas Neue (粗体)</option>
                      <option value="Righteous">Righteous (艺术)</option>
                      <option value="Lobster">Lobster (艺术手写)</option>
                      <option value="Georgia">Georgia</option>
                      <option value="Times New Roman">Times New Roman</option>
                      <option value="Courier New">Courier New</option>
                      <option value="Verdana">Verdana</option>
                      <option value="Impact">Impact</option>
                      <option value="Microsoft YaHei">微软雅黑</option>
                      <option value="SimSun">宋体</option>
                      <option value="SimHei">黑体</option>
                      <option value="KaiTi">楷体</option>
                    </select>
                  </div>
                  <div className="panel-row" style={{ gap: '6px' }}>
                    <button
                      className="btn btn-ghost"
                      style={{
                        fontWeight: 'bold', minWidth: '32px', padding: '4px',
                        background: (selectedElement.fabricObj as any).fontWeight === 'bold' ? 'var(--accent-soft)' : undefined
                      }}
                      onClick={() => updateTextProperty('fontWeight', (selectedElement.fabricObj as any).fontWeight !== 'bold')}
                      id="prop-bold"
                    >B</button>
                    <button
                      className="btn btn-ghost"
                      style={{
                        fontStyle: 'italic', minWidth: '32px', padding: '4px',
                        background: (selectedElement.fabricObj as any).fontStyle === 'italic' ? 'var(--accent-soft)' : undefined
                      }}
                      onClick={() => updateTextProperty('fontStyle', (selectedElement.fabricObj as any).fontStyle !== 'italic')}
                      id="prop-italic"
                    >I</button>
                  </div>
                </div>
              )}

              {/* Special Actions (e.g. Masking) */}
              {selectedElement.category === 'borders' && (
                <div className="panel-section">
                  <div className="panel-section-title">高级操作</div>
                  <button
                    className={`btn ${clipElementId === selectedElement.id ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => toggleCanvasMask(selectedElement)}
                    style={{ width: '100%', gap: '8px' }}
                  >
                    {clipElementId === selectedElement.id ? '🔓 取消画布裁剪' : '✂️ 设为画布裁剪框'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="no-selection">
              <div className="no-selection-icon">🎯</div>
              <div className="no-selection-title">未选中元素</div>
              <div className="no-selection-hint">
                从左侧点击添加元素到画布，<br />
                或在画布上选中已有元素来编辑属性
              </div>
            </div>
          )}

        </aside>
      </div>

      {/* ===== Showcase Gallery Modal ===== */}
      {showSaveList && (
        <div className="modal-overlay" onClick={() => setShowSaveList(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ width: '800px', maxWidth: '95vw' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h2 className="modal-title" style={{ margin: 0, fontSize: '20px' }}>🌍 作品展示中心</h2>
              <button className="btn-icon" onClick={() => setShowSaveList(false)}>✕</button>
            </div>

            {/* Gallery Tabs */}
            <div className="gallery-tabs">
              <div
                className={`gallery-tab ${galleryTab === 'featured' ? 'active' : ''}`}
                onClick={() => setGalleryTab('featured')}
              >
                精选作品案例
              </div>
              <div
                className={`gallery-tab ${galleryTab === 'local' ? 'active' : ''}`}
                onClick={() => setGalleryTab('local')}
              >
                我的本地草稿
              </div>
            </div>

            <div style={{ maxHeight: '70vh', overflowY: 'auto', paddingRight: '8px', paddingBottom: '10px' }}>
              {galleryTab === 'featured' ? (
                <div className="featured-grid">
                  {featuredWorks.map(work => (
                    <div key={work.id} className="featured-card">
                      <div className="featured-preview">
                        <span style={{ filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))' }}>{work.thumbnail}</span>
                        <div className="featured-badge">官方推荐</div>
                      </div>
                      <div className="featured-info">
                        <div className="featured-title">{work.name}</div>
                        <div className="featured-meta">由 {work.author} 创作 • 包含 {work.data.objects?.length || 0} 个图层</div>
                        <button
                          className="btn btn-primary"
                          style={{ width: '100%', padding: '10px', fontSize: '13px' }}
                          onClick={() => {
                            loadDesign(work as any);
                          }}
                        >
                          在此基础上创作 ✨
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {savedDesigns.length === 0 ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-tertiary)', background: 'var(--bg-tertiary)', borderRadius: '12px' }}>
                      <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }}>📝</div>
                      <div style={{ fontSize: '14px', fontWeight: 600 }}>还没有保存任何设计</div>
                      <div style={{ fontSize: '12px', marginTop: '8px' }}>在画布中添加元素后，点击右上角的"保存"按钮即可保存到此处</div>
                    </div>
                  ) : (
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                      gap: '16px',
                    }}>
                      {savedDesigns.map(design => (
                        <div key={design.id} style={{
                          padding: '16px',
                          borderRadius: '12px',
                          background: 'var(--bg-tertiary)',
                          border: '1px solid var(--border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          position: 'relative'
                        }} className="saved-design-card" onClick={() => loadDesign(design)}>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', fontSize: '14px' }}>
                            {design.name}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '16px' }}>
                            📅 {new Date(design.createdAt).toLocaleString()}
                            <br />
                            🧱 图层数: {design.data.objects ? design.data.objects.length : 0}
                          </div>
                          <div style={{ marginTop: 'auto', display: 'flex', gap: '8px' }}>
                            <button className="btn btn-primary" style={{ flex: 1, padding: '7px' }} onClick={(e) => { e.stopPropagation(); loadDesign(design); }}>打开编辑</button>
                            <button className="btn btn-ghost" style={{ padding: '7px', minWidth: '36px' }} onClick={(e) => deleteSavedDesign(design.id, e)}>🗑️</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===== Export Modal ===== */}
      {showExport && (
        <div className="modal-overlay" onClick={() => setShowExport(false)} id="export-modal">
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">📥 导出设计</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.6 }}>
              选择导出格式。SVG 格式推荐用于激光切割，PNG 格式用于预览分享。
            </p>

            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
              <button
                className="btn btn-primary"
                style={{ flex: 1, padding: '16px', flexDirection: 'column', gap: '4px' }}
                onClick={() => handleExport('svg')}
                id="export-svg"
              >
                <span style={{ fontSize: '24px' }}>📐</span>
                <span>SVG (激光切割)</span>
              </button>
              <button
                className="btn btn-ghost"
                style={{ flex: 1, padding: '16px', flexDirection: 'column', gap: '4px' }}
                onClick={() => handleExport('png')}
                id="export-png"
              >
                <span style={{ fontSize: '24px' }}>🖼️</span>
                <span>PNG (高清预览)</span>
              </button>
            </div>

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowExport(false)}>取消</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Custom Dialog Modal ===== */}
      {dialogState && (
        <div className="modal-overlay" onClick={handleDialogClose} style={{ zIndex: 9999 }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ minWidth: '320px', maxWidth: '400px', padding: '24px' }}>
            <h2 className="modal-title" style={{ marginBottom: '16px', fontSize: '18px' }}>
              {dialogState.type === 'confirm' ? '⚠️ ' : '✏️ '}
              {dialogState.title}
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.5 }}>
              {dialogState.message}
            </p>

            {dialogState.type === 'prompt' && (
              <input
                type="text"
                autoFocus
                className="ai-input"
                style={{ width: '100%', marginBottom: '4px' }}
                value={dialogState.inputValue || ''}
                onChange={e => setDialogState({ ...dialogState, inputValue: e.target.value })}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleDialogConfirm();
                }}
              />
            )}

            <div className="modal-actions" style={{ marginTop: '20px' }}>
              <button className="btn btn-ghost" onClick={handleDialogClose}>取消</button>
              <button className="btn btn-primary" onClick={handleDialogConfirm}>确定</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Toast ===== */}
      {toast && (
        <div className={`toast ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`} id="toast">
          {toast.type === 'success' ? '✅' : '❌'} {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
