import { PAGE_SIZE } from "@/lib/constants";
import type { Project } from "@/lib/types";

export interface PreviewProject extends Project {
  previewOnly: true;
  creatorLabel: string;
}

const PREVIEW_DEFAULTS = {
  previewOnly: true as const,
  owner_id: "",
  target_audience: null,
  how_it_works: null,
  features: null,
  achievements: null,
  academic_context: null,
  github_url: null,
  demo_url: null,
  documentation_url: null,
  video_url: null,
  paper_url: null,
};

export const SHOWCASE_PREVIEWS: PreviewProject[] = [
  {
    ...PREVIEW_DEFAULTS,
    id: "preview-pulmo-ai",
    slug: "pulmo-ai-chest-xray-triage",
    title: "PulmoAI — Chest X-Ray Triage",
    tagline: "Grad-CAM visual localization dashboard for pneumonia and pleural effusion screening.",
    description:
      "Academic biomedical vision prototype that overlays calibrated heatmaps on chest radiographs and structures pre-diagnostic findings for clinical review workflows.",
    problem_statement:
      "Rural clinics often lack round-the-clock radiologists to triage urgent thoracic scans quickly.",
    solution:
      "A fine-tuned ResNet vision pipeline paired with an interactive review interface highlighting regions of interest and confidence metrics.",
    category_id: "default-cat-0",
    project_type: "Research Project",
    status: "Prototype",
    visibility: "public",
    cover_image_url: "/images/pulmo-ai.jpg",
    is_featured: true,
    is_draft: false,
    is_archived: false,
    views_count: 1420,
    likes_count: 184,
    bookmarks_count: 67,
    comments_count: 23,
    created_at: "2026-10-12T00:00:00Z",
    updated_at: "2026-11-28T00:00:00Z",
    published_at: "2026-10-15T00:00:00Z",
    creatorLabel: "Bio-AI Lab Team",
    category: {
      id: "default-cat-0",
      name: "AI & Machine Learning",
      slug: "ai-machine-learning",
    },
    technologies: [
      { id: "t-py", name: "Python", slug: "python", category: "Language", created_at: "" },
      { id: "t-pt", name: "PyTorch", slug: "pytorch", category: "AI / ML", created_at: "" },
      { id: "t-next", name: "Next.js", slug: "nextjs", category: "Framework", created_at: "" },
    ],
  },
  {
    id: "preview-iot-campus",
    ...PREVIEW_DEFAULTS,
    slug: "campuspulse-esp32-air-node",
    title: "CampusPulse — Solar Air Node",
    tagline: "Self-powered ESP32 environmental telemetry station with OLED readout and MQTT relay.",
    description:
      "Low-power outdoor sensor node measuring temperature, humidity, and air quality index across campus walkways, powered by a compact solar panel and Li-ion charger module.",
    problem_statement:
      "Campus facilities lacked granular micro-climate and air-quality data near engineering blocks.",
    solution:
      "Modular breadboard-to-PCB sensor rig transmitting periodic telemetry over Wi-Fi to an open time-series backend.",
    category_id: "default-cat-5",
    project_type: "Major Project",
    status: "Completed",
    visibility: "public",
    cover_image_url: "/images/iot-campus.jpg",
    is_featured: true,
    is_draft: false,
    is_archived: false,
    views_count: 980,
    likes_count: 129,
    bookmarks_count: 42,
    comments_count: 14,
    created_at: "2026-09-20T00:00:00Z",
    updated_at: "2026-11-18T00:00:00Z",
    published_at: "2026-09-24T00:00:00Z",
    creatorLabel: "Embedded Systems Group",
    category: {
      id: "default-cat-5",
      name: "IoT & Robotics",
      slug: "iot-robotics",
    },
    technologies: [
      { id: "t-esp", name: "ESP32", slug: "esp32", category: "Hardware", created_at: "" },
      { id: "t-cpp", name: "C++", slug: "cpp", category: "Language", created_at: "" },
      { id: "t-mqtt", name: "MQTT", slug: "mqtt", category: "IoT", created_at: "" },
    ],
  },
  {
    id: "preview-agri-vision",
    ...PREVIEW_DEFAULTS,
    slug: "agriscan-mobile-crop-doctor",
    title: "AgriScan — Leaf Disease App",
    tagline: "Offline-capable mobile camera scanner detecting tomato blight and nutrient stress.",
    description:
      "Cross-platform mobile application running quantized MobileNet inference directly on device so farmers can diagnose crop leaf infections without cell coverage.",
    problem_statement:
      "Smallholder farms lose significant yield when fungal blight goes unrecognized in early stages.",
    solution:
      "On-device camera bounding box detection paired with clear visual treatment checklists.",
    category_id: "default-cat-2",
    project_type: "Hackathon Project",
    status: "Completed",
    visibility: "public",
    cover_image_url: "/images/agri-vision.jpg",
    is_featured: true,
    is_draft: false,
    is_archived: false,
    views_count: 1185,
    likes_count: 162,
    bookmarks_count: 58,
    comments_count: 19,
    created_at: "2026-10-02T00:00:00Z",
    updated_at: "2026-11-22T00:00:00Z",
    published_at: "2026-10-05T00:00:00Z",
    creatorLabel: "AgriTech Hack Team",
    category: {
      id: "default-cat-2",
      name: "App Development",
      slug: "app-development",
    },
    technologies: [
      { id: "t-flt", name: "Flutter", slug: "flutter", category: "Framework", created_at: "" },
      { id: "t-tf", name: "TensorFlow", slug: "tensorflow", category: "AI / ML", created_at: "" },
      { id: "t-py", name: "Python", slug: "python", category: "Language", created_at: "" },
    ],
  },
  {
    id: "preview-terraflood",
    ...PREVIEW_DEFAULTS,
    slug: "terraflood-coastal-modeling",
    title: "TerraFlood — Coastal Risk Map",
    tagline: "Geospatial inundation depth visualizer combining rainfall forecasts and SAR water masks.",
    description:
      "Interactive coastal observatory dashboard layering thermal infrared imagery, LiDAR elevation contours, and 48-hour rainfall curves for urban flood preparedness.",
    problem_statement:
      "Public flood alerts rarely convey block-level water depth projections in an accessible map view.",
    solution:
      "Multi-layer raster visualization combining satellite water masks with local elevation profiles.",
    category_id: "default-cat-3",
    project_type: "Research Project",
    status: "Open Source",
    visibility: "public",
    cover_image_url: "/images/terraflood.jpg",
    is_featured: true,
    is_draft: false,
    is_archived: false,
    views_count: 1640,
    likes_count: 215,
    bookmarks_count: 89,
    comments_count: 31,
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-12-02T00:00:00Z",
    published_at: "2026-11-03T00:00:00Z",
    creatorLabel: "GeoData Collective",
    category: {
      id: "default-cat-3",
      name: "Data Science",
      slug: "data-science",
    },
    technologies: [
      { id: "t-py", name: "Python", slug: "python", category: "Language", created_at: "" },
      { id: "t-react", name: "React", slug: "react", category: "Framework", created_at: "" },
      { id: "t-pg", name: "PostgreSQL", slug: "postgresql", category: "Database", created_at: "" },
    ],
  },
  {
    id: "preview-netsentinel",
    ...PREVIEW_DEFAULTS,
    slug: "netsentinel-packet-monitor",
    title: "NetSentinel — Packet Monitor",
    tagline: "Real-time intrusion alert console with subnet risk matrix and anomaly timeline.",
    description:
      "Network security lab tool capturing PCAP streams to surface brute-force probes, DNS tunneling entropy spikes, and lateral port scans across segmented lab subnets.",
    problem_statement:
      "Raw packet captures are hard to triage quickly during university cyber defense exercises.",
    solution:
      "Lightweight collector feeding an alert matrix, packet anomaly chart, and filterable log inspector.",
    category_id: "default-cat-4",
    project_type: "Academic Project",
    status: "Open Source",
    visibility: "public",
    cover_image_url: "/images/netsentinel.jpg",
    is_featured: true,
    is_draft: false,
    is_archived: false,
    views_count: 1310,
    likes_count: 147,
    bookmarks_count: 61,
    comments_count: 18,
    created_at: "2026-10-18T00:00:00Z",
    updated_at: "2026-11-29T00:00:00Z",
    published_at: "2026-10-20T00:00:00Z",
    creatorLabel: "InfoSec Club",
    category: {
      id: "default-cat-4",
      name: "Cybersecurity",
      slug: "cybersecurity",
    },
    technologies: [
      { id: "t-go", name: "Go", slug: "go", category: "Language", created_at: "" },
      { id: "t-ts", name: "TypeScript", slug: "typescript", category: "Language", created_at: "" },
      { id: "t-docker", name: "Docker", slug: "docker", category: "DevOps", created_at: "" },
    ],
  },
  {
    id: "preview-pcb-synth",
    ...PREVIEW_DEFAULTS,
    slug: "protosynth-analog-pcb",
    title: "ProtoSynth — Modular PCB Synth",
    tagline: "Custom matte-black PCB synthesizer with OLED waveform monitor and MIDI input.",
    description:
      "Hand-routed analog-digital hybrid synthesizer enclosed in walnut framing, featuring 16 rotary controls, dedicated envelope shaping, and real-time oscilloscope feedback.",
    problem_statement:
      "Commercial desktop synthesizers rarely expose internal signal routing for electronics learners.",
    solution:
      "Open schematic PCB with color-coded braided patch harnesses and onboard waveform diagnostics.",
    category_id: "default-cat-6",
    project_type: "Personal Project",
    status: "Completed",
    visibility: "public",
    cover_image_url: "/images/pcb-synth.jpg",
    is_featured: false,
    is_draft: false,
    is_archived: false,
    views_count: 1090,
    likes_count: 196,
    bookmarks_count: 74,
    comments_count: 26,
    created_at: "2026-09-10T00:00:00Z",
    updated_at: "2026-11-12T00:00:00Z",
    published_at: "2026-09-14T00:00:00Z",
    creatorLabel: "Audio Hardware Bench",
    category: {
      id: "default-cat-6",
      name: "Electronics",
      slug: "electronics",
    },
    technologies: [
      { id: "t-cpp", name: "C++", slug: "cpp", category: "Language", created_at: "" },
      { id: "t-ard", name: "Arduino", slug: "arduino", category: "Hardware", created_at: "" },
    ],
  },
  {
    id: "preview-api-tracer",
    ...PREVIEW_DEFAULTS,
    slug: "tracelens-distributed-tracer",
    title: "TraceLens — Distributed Tracer",
    tagline: "Service topology graph and request waterfall inspector for microservice latency.",
    description:
      "Developer observability prototype mapping multi-hop API latency across auth, order, database, and worker services with span breakdown charts and HTTP header debugging.",
    problem_statement:
      "Tracing tail-latency bottlenecks across student microservice projects requires heavy commercial agents.",
    solution:
      "Zero-config OpenTelemetry-compatible collector paired with a clean waterfall and topology viewer.",
    category_id: "default-cat-1",
    project_type: "Open Source Project",
    status: "In Development",
    visibility: "public",
    cover_image_url: "/images/api-tracer.jpg",
    is_featured: true,
    is_draft: false,
    is_archived: false,
    views_count: 1520,
    likes_count: 201,
    bookmarks_count: 83,
    comments_count: 27,
    created_at: "2026-11-08T00:00:00Z",
    updated_at: "2026-12-04T00:00:00Z",
    published_at: "2026-11-10T00:00:00Z",
    creatorLabel: "Systems Guild",
    category: {
      id: "default-cat-1",
      name: "Web Development",
      slug: "web-development",
    },
    technologies: [
      { id: "t-ts", name: "TypeScript", slug: "typescript", category: "Language", created_at: "" },
      { id: "t-rust", name: "Rust", slug: "rust", category: "Language", created_at: "" },
      { id: "t-redis", name: "Redis", slug: "redis", category: "Database", created_at: "" },
    ],
  },
  {
    id: "preview-robotics-rover",
    ...PREVIEW_DEFAULTS,
    slug: "roveros-autonomous-chassis",
    title: "RoverOS — LiDAR Field Rover",
    tagline: "Machined aluminum 4WD rover running ROS 2 SLAM navigation and onboard compute.",
    description:
      "Custom-fabricated autonomous ground robot featuring independent geared hub motors, mast-mounted 2D LiDAR, embedded power distribution, and real-time mapping telemetry.",
    problem_statement:
      "Off-the-shelf educational kits lack structural durability and modular payload rails for outdoor trials.",
    solution:
      "CNC sheet-aluminum chassis integrating standard single-board compute and ROS 2 navigation stacks.",
    category_id: "default-cat-5",
    project_type: "Major Project",
    status: "Prototype",
    visibility: "public",
    cover_image_url: "/images/robotics-rover.jpg",
    is_featured: false,
    is_draft: false,
    is_archived: false,
    views_count: 1730,
    likes_count: 248,
    bookmarks_count: 95,
    comments_count: 34,
    created_at: "2026-10-25T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    published_at: "2026-10-27T00:00:00Z",
    creatorLabel: "Mechatronics Team",
    category: {
      id: "default-cat-5",
      name: "IoT & Robotics",
      slug: "iot-robotics",
    },
    technologies: [
      { id: "t-ros", name: "ROS 2", slug: "ros-2", category: "Robotics", created_at: "" },
      { id: "t-rpi", name: "Raspberry Pi", slug: "raspberry-pi", category: "Hardware", created_at: "" },
      { id: "t-cpp", name: "C++", slug: "cpp", category: "Language", created_at: "" },
    ],
  },
  {
    id: "preview-drone-ctrl",
    ...PREVIEW_DEFAULTS,
    slug: "skymesh-research-quadcopter",
    title: "SkyMesh — Flight Controller",
    tagline: "Carbon-fiber research quadcopter with custom telemetry board and autonomous waypoints.",
    description:
      "University aerospace build testing redundant IMU sensor fusion, long-range RTK telemetry links, and lightweight 3D-printed landing gear in open field conditions.",
    problem_statement:
      "Proprietary drone autopilots restrict access to low-level attitude loops needed for control research.",
    solution:
      "Open flight-controller carrier board exposing full PID tuning and real-time black-box logging.",
    category_id: "default-cat-7",
    project_type: "Research Project",
    status: "Looking for Contributors",
    visibility: "public",
    cover_image_url: "/images/drone-ctrl.jpg",
    is_featured: false,
    is_draft: false,
    is_archived: false,
    views_count: 1260,
    likes_count: 173,
    bookmarks_count: 64,
    comments_count: 21,
    created_at: "2026-10-08T00:00:00Z",
    updated_at: "2026-11-26T00:00:00Z",
    published_at: "2026-10-10T00:00:00Z",
    creatorLabel: "Aero Controls Lab",
    category: {
      id: "default-cat-7",
      name: "Research & Innovation",
      slug: "research-innovation",
    },
    technologies: [
      { id: "t-cpp", name: "C++", slug: "cpp", category: "Language", created_at: "" },
      { id: "t-py", name: "Python", slug: "python", category: "Language", created_at: "" },
      { id: "t-esp", name: "ESP32", slug: "esp32", category: "Hardware", created_at: "" },
    ],
  },
  {
    id: "preview-wearable-band",
    ...PREVIEW_DEFAULTS,
    slug: "pulseband-biometric-wearable",
    title: "PulseBand — Biometric Wristband",
    tagline: "Compact OLED ECG and SpO2 wearable prototype designed for continuous athlete monitoring.",
    description:
      "Ergonomic matte-black enclosure housing an ultra-low-power BLE microcontroller, optical pulse oximeter, and curved display showing real-time heart-rate waveforms.",
    problem_statement:
      "Most student biometric prototypes remain bulky desk breadboards unsuitable for motion testing.",
    solution:
      "Custom rigid-flex PCB packaged into a breathable strap with multi-day battery life.",
    category_id: "default-cat-6",
    project_type: "Startup Prototype",
    status: "Prototype",
    visibility: "public",
    cover_image_url: "/images/wearable-band.jpg",
    is_featured: false,
    is_draft: false,
    is_archived: false,
    views_count: 1410,
    likes_count: 189,
    bookmarks_count: 72,
    comments_count: 22,
    created_at: "2026-11-12T00:00:00Z",
    updated_at: "2026-12-05T00:00:00Z",
    published_at: "2026-11-14T00:00:00Z",
    creatorLabel: "Wearable Design Studio",
    category: {
      id: "default-cat-6",
      name: "Electronics",
      slug: "electronics",
    },
    technologies: [
      { id: "t-cpp", name: "C++", slug: "cpp", category: "Language", created_at: "" },
      { id: "t-figma", name: "Figma", slug: "figma", category: "Design", created_at: "" },
    ],
  },
];

export function filterPreviewProjects(filters: {
  q?: string;
  category?: string;
  type?: string;
  status?: string;
  tech?: string;
  sort?: string;
  page?: number;
}) {
  let items = [...SHOWCASE_PREVIEWS];

  if (filters.category) {
    items = items.filter((p) => p.category?.slug === filters.category);
  }
  if (filters.type) {
    items = items.filter((p) => p.project_type === filters.type);
  }
  if (filters.status) {
    items = items.filter((p) => p.status === filters.status);
  }
  if (filters.tech) {
    const slug = filters.tech.toLowerCase();
    items = items.filter((p) =>
      (p.technologies || []).some((t) => t.slug.toLowerCase() === slug)
    );
  }
  if (filters.q && filters.q.trim()) {
    const q = filters.q.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.project_type.toLowerCase().includes(q) ||
        (p.category?.name || "").toLowerCase().includes(q) ||
        (p.technologies || []).some((t) => t.name.toLowerCase().includes(q))
    );
  }

  switch (filters.sort) {
    case "views":
      items.sort((a, b) => (b.views_count || 0) - (a.views_count || 0));
      break;
    case "likes":
      items.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
      break;
    case "bookmarks":
      items.sort((a, b) => (b.bookmarks_count || 0) - (a.bookmarks_count || 0));
      break;
    case "updated":
      items.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      break;
    default:
      items.sort((a, b) => (b.published_at || "").localeCompare(a.published_at || ""));
      break;
  }

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, filters.page || 1), totalPages);
  const start = (page - 1) * PAGE_SIZE;

  return {
    projects: items.slice(start, start + PAGE_SIZE),
    total,
    page,
    totalPages,
  };
}
