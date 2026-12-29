-- ProjectFolio Reference Seed Data (Production-safe lookup tables)
-- Contains eligible academic programs, project categories, and core technologies.

INSERT INTO public.education_programs (name) VALUES
  ('B.Tech'),
  ('B.E.'),
  ('M.Tech'),
  ('M.E.'),
  ('Diploma Engineering'),
  ('BCA'),
  ('MCA'),
  ('B.Sc. Computer Science'),
  ('B.Sc. Information Technology'),
  ('B.Sc. Data Science'),
  ('B.Sc. Artificial Intelligence'),
  ('B.Sc. Cybersecurity'),
  ('Other Technology / Engineering Program')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.categories (name, slug, description) VALUES
  ('AI & Machine Learning', 'ai-machine-learning', 'LLMs, computer vision, NLP, reinforcement learning, and applied AI builds.'),
  ('Web Development', 'web-development', 'Full-stack web apps, SaaS prototypes, developer tools, and APIs.'),
  ('App Development', 'app-development', 'Android, iOS, Flutter, React Native, and cross-platform student apps.'),
  ('Data Science', 'data-science', 'Analytics platforms, geospatial modeling, visualizations, and forecasting.'),
  ('Cybersecurity', 'cybersecurity', 'Threat detection, cryptography, network analysis, and security research.'),
  ('IoT & Robotics', 'iot-robotics', 'Autonomous rovers, smart sensors, embedded systems, and ROS builds.'),
  ('Electronics', 'electronics', 'PCB design, VLSI, microcontrollers, power systems, and signal processing.'),
  ('Research & Innovation', 'research-innovation', 'Academic papers, lab experiments, novel algorithms, and prototypes.'),
  ('Other Technical Domains', 'other-technical-domains', 'Cloud infrastructure, game engines, AR/VR, blockchain, and interdisciplinary builds.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.technologies (name, slug, category) VALUES
  ('TypeScript', 'typescript', 'Language'),
  ('JavaScript', 'javascript', 'Language'),
  ('Python', 'python', 'Language'),
  ('C++', 'cpp', 'Language'),
  ('Rust', 'rust', 'Language'),
  ('Go', 'go', 'Language'),
  ('Java', 'java', 'Language'),
  ('Kotlin', 'kotlin', 'Language'),
  ('SQL', 'sql', 'Language'),
  ('React', 'react', 'Framework'),
  ('Next.js', 'nextjs', 'Framework'),
  ('Node.js', 'nodejs', 'Runtime'),
  ('FastAPI', 'fastapi', 'Framework'),
  ('Django', 'django', 'Framework'),
  ('Flask', 'flask', 'Framework'),
  ('Flutter', 'flutter', 'Framework'),
  ('React Native', 'react-native', 'Framework'),
  ('Tailwind CSS', 'tailwind-css', 'Styling'),
  ('PyTorch', 'pytorch', 'AI / ML'),
  ('TensorFlow', 'tensorflow', 'AI / ML'),
  ('scikit-learn', 'scikit-learn', 'AI / ML'),
  ('OpenCV', 'opencv', 'AI / ML'),
  ('LangChain', 'langchain', 'AI / ML'),
  ('PostgreSQL', 'postgresql', 'Database'),
  ('Supabase', 'supabase', 'Platform'),
  ('MongoDB', 'mongodb', 'Database'),
  ('Redis', 'redis', 'Database'),
  ('Docker', 'docker', 'DevOps'),
  ('Kubernetes', 'kubernetes', 'DevOps'),
  ('ROS 2', 'ros-2', 'Robotics'),
  ('ESP32', 'esp32', 'Hardware'),
  ('Arduino', 'arduino', 'Hardware'),
  ('Raspberry Pi', 'raspberry-pi', 'Hardware'),
  ('MQTT', 'mqtt', 'IoT'),
  ('GraphQL', 'graphql', 'API'),
  ('Figma', 'figma', 'Design')
ON CONFLICT (slug) DO NOTHING;
