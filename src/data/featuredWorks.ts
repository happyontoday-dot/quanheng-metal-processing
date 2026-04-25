export interface FeaturedWork {
  id: string;
  name: string;
  author: string;
  createdAt: number;
  thumbnail: string;
  data: any;
  metalColorId: string;
}

export const featuredWorks: FeaturedWork[] = [
  {
    id: 'sample-1',
    name: '森系之光',
    author: '官方精选',
    createdAt: Date.now(),
    metalColorId: 'matte-black',
    thumbnail: '🏞️', // Using emoji for now as placeholder for visual cards
    data: {
      version: "5.3.0",
      objects: [
        {
          type: "image",
          version: "5.3.0",
          left: 400,
          top: 300,
          width: 200,
          height: 200,
          scaleX: 2.5,
          scaleY: 2.5,
          originX: "center",
          originY: "center",
          _customId: "bg-frame",
          _customName: "圆框",
          _presetId: "solid-circle",
          _sourceType: "svg",
          _customColorId: "matte-black",
          src: "data:image/svg+xml;charset=utf-8,%3Csvg%20viewBox%3D%220%200%20200%20200%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Ccircle%20cx%3D%22100%22%20cy%3D%22100%22%20r%3D%2290%22%20fill%3D%22%231a1a1a%22%20%2F%3E%3C%2Fsvg%3E"
        },
        {
          type: "image",
          left: 320,
          top: 280,
          scaleX: 0.8,
          scaleY: 0.8,
          width: 200,
          height: 200,
          _customId: "tree-1",
          _customName: "杉树",
          _presetId: "fir-tree",
          _sourceType: "svg",
          _customColorId: "matte-black",
        },
        {
          type: "image",
          left: 480,
          top: 280,
          scaleX: 0.8,
          scaleY: 0.8,
          width: 200,
          height: 200,
          _customId: "tree-2",
          _customName: "松树",
          _presetId: "pine-tree",
          _sourceType: "svg",
          _customColorId: "matte-black",
        },
        {
          type: "image",
          left: 400,
          top: 400,
          scaleX: 0.6,
          scaleY: 0.6,
          originX: "center",
          width: 200,
          height: 200,
          _customId: "deer-main",
          _customName: "鹿",
          _presetId: "deer",
          _sourceType: "svg",
          _customColorId: "matte-black",
        }
      ]
    }
  },
  {
    id: 'sample-2',
    name: '罗盘传说',
    author: '官方精选',
    createdAt: Date.now(),
    metalColorId: 'brushed-steel',
    thumbnail: '🧭',
    data: {
      version: "5.3.0",
      objects: [
        {
          type: "image",
          left: 400,
          top: 300,
          width: 200,
          height: 200,
          scaleX: 2.2,
          scaleY: 2.2,
          originX: "center",
          originY: "center",
          _customId: "hex-frame",
          _customName: "六边形框",
          _presetId: "solid-hexagon",
          _sourceType: "svg",
          _customColorId: "brushed-steel"
        },
        {
          type: "image",
          left: 400,
          top: 300,
          scaleX: 1.2,
          scaleY: 1.2,
          originX: "center",
          originY: "center",
          _customId: "center-compass",
          _customName: "罗盘",
          _presetId: "compass",
          _sourceType: "svg",
          _customColorId: "brushed-steel"
        }
      ]
    }
  },
  {
    id: 'sample-3',
    name: '艺术生活',
    author: '官方精选',
    createdAt: Date.now(),
    metalColorId: 'gold',
    thumbnail: '✨',
    data: {
      version: "5.3.0",
      objects: [
        {
          type: "image",
          left: 400,
          top: 300,
          width: 200,
          height: 200,
          scaleX: 2.0,
          scaleY: 2.0,
          originX: "center",
          originY: "center",
          _customId: "round-frame",
          _customName: "圆角框",
          _presetId: "solid-rounded",
          _sourceType: "svg",
          _customColorId: "gold"
        },
        {
          type: "group",
          left: 400,
          top: 380,
          originX: "center",
          _customId: "arc-text-1",
          _customName: "艺术字: METALFORGE",
          _isArcText: true,
          _arcText: "METALFORGE",
          _arcRadius: 100,
          _arcFontSize: 24,
          _arcFontFamily: "Montserrat",
          _arcFontBold: true,
          _arcPosition: "top",
          _customColorId: "gold"
        }
      ]
    }
  }
];
