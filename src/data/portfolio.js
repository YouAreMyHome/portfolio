import { IMAGES } from './images'

export const personalInfo = {
  name: "Le Trong Nghia",
  title: "Full-stack Developer",
  titleEn: "Full-stack Developer",
  tagline: "Full-stack Developer • Three.js • React • Node.js",
  taglineEn: "Full-stack Developer • Three.js • React • Node.js",
  email: "ltn66441@gmail.com",
  phone: "(+84) 0778706084",
  github: "https://github.com/YouAreMyHome",
  linkedin: "https://www.linkedin.com/in/youaremyhome/",
  website: "https://www.nghiaroom.cv/",
  location: "TP. Hồ Chí Minh, Việt Nam 🇻🇳",
  locationEn: "Ho Chi Minh City, Vietnam 🇻🇳",
}

export const aboutMe = {
  intro: "Xin chào! Mình là Nghĩa — một Full-stack Developer yêu thích xây dựng web tương tác 3D và những sản phẩm có hồn.",
  introEn: "Hello! I'm Nghia — a Full-stack Developer passionate about interactive 3D web experiences and thoughtful products.",
  description: `
    Lập trình viên Full-stack chuyên về phát triển web với niềm đam mê 
    tạo ra các ứng dụng hiệu quả, thân thiện với người dùng. Mình luôn tìm kiếm 
    cơ hội để học hỏi công nghệ mới và xây dựng những sản phẩm có giá trị.
  `,
  descriptionEn: `
    A Full-stack Developer specializing in web development with a passion for
    creating efficient, user-friendly applications. I'm always seeking opportunities
    to learn new technologies and build valuable products.
  `,
  highlights: [
    "Cử nhân CNTT (tốt nghiệp 2026) — Full-stack Developer",
    "Đam mê Full-stack Development",
    "Thích tạo ra những trải nghiệm tương tác",
    "Luôn tìm tòi và học hỏi công nghệ mới",
  ],
  highlightsEn: [
    "B.Sc. in IT Graduate (2026) — Full-stack Developer",
    "Passionate about Full-stack Development",
    "Love creating interactive experiences",
    "Always exploring and learning new technologies",
  ],
}

export const skills = {
  frontend: [
    { name: "React", level: 90 },
    { name: "TypeScript", level: 85 },
    { name: "Three.js", level: 75 },
    { name: "Tailwind CSS", level: 90 },
    { name: "Next.js", level: 80 },
  ],
  backend: [
    { name: "Node.js", level: 85 },
    { name: "Python", level: 80 },
    { name: "PostgreSQL", level: 75 },
    { name: "MongoDB", level: 70 },
    { name: ".NET", level: 80 },],
  tools: [
    { name: "Git", level: 90 },
    { name: "Docker", level: 50 },
    { name: "VS Code", level: 95 },
  ],
}

export const projects = [
  {
    id: 1,
    title: "SHN Gear - E-commerce Platform",
    description: "Nền tảng thương mại điện tử hiện đại cho thiết bị gaming với tính năng quản lý đơn hàng và thanh toán tích hợp.",
    descriptionEn: "Modern e-commerce platform for gaming equipment with order management and integrated payment features.",
    fullDescription: "SHN Gear là một nền tảng thương mại điện tử toàn diện được thiết kế đặc biệt cho cộng đồng gaming. Hệ thống được xây dựng với kiến trúc hiện đại, đảm bảo hiệu suất cao và khả năng mở rộng.",
    fullDescriptionEn: "SHN Gear is a comprehensive e-commerce platform designed specifically for the gaming community. Built with modern architecture ensuring high performance and scalability.",
    image: IMAGES.project1,
    tags: ["React", "Node.js", "MongoDB", "Stripe API", "Tailwind CSS"],
    features: [
      "Hệ thống xác thực người dùng an toàn với JWT",
      "Quản lý sản phẩm với hình ảnh và mô tả chi tiết",
      "Giỏ hàng và quy trình thanh toán tối ưu",
      "Tích hợp thanh toán trực tuyến với Stripe",
      "Dashboard quản trị viên cho quản lý đơn hàng",
      "Responsive design cho mọi thiết bị"
    ],
    featuresEn: [
      "Secure user authentication with JWT",
      "Product management with images and detailed descriptions",
      "Optimized shopping cart and checkout flow",
      "Online payment integration with Stripe",
      "Admin dashboard for order management",
      "Responsive design for all devices"
    ],
    role: "Full-stack Developer",
    team: "3 thành viên",
    teamEn: "3 members",
    duration: "4 tháng",
    durationEn: "4 months",
    github: "https://github.com/Waito3007/SHNGear.git",
    demo: "https://github.com/Waito3007/SHNGear.git",
    featured: true,
    caseStudy: {
      problem: "Người mua gaming gear cần tìm kiếm nhanh theo phân khúc, quản lý giỏ hàng ổn định và thanh toán trực tuyến an toàn.",
      architecture: "Frontend React + Tailwind giao tiếp REST API Node.js/MongoDB, xác thực JWT và webhook Stripe API tách lớp.",
      impact: "Hoàn thiện trọn vẹn luồng mua hàng → thanh toán Stripe → dashboard quản lý đơn trong 4 tháng cùng nhóm 3 thành viên."
    },
    caseStudyEn: {
      problem: "Gaming gear shoppers needed fast catalog filtering, reliable cart state, and secure online checkout.",
      architecture: "React + Tailwind client backed by Node.js/MongoDB REST services, JWT auth, and integrated Stripe checkout.",
      impact: "Delivered full storefront, Stripe payment flow, and order management admin dashboard in 4 months with a 3-member team."
    },
  },
  {
    id: 2,
    title: "Hotel Booking Management System",
    description: "Hệ thống quản lý đặt phòng khách sạn với Node.js, React và MongoDB, hỗ trợ đầy đủ chức năng cho khách hàng và quản trị viên.",
    descriptionEn: "Hotel booking management system with Node.js, React and MongoDB, supporting full functionality for customers and administrators.",
    fullDescription: "Hệ thống quản lý đặt phòng khách sạn toàn diện được phát triển bởi đội ngũ sinh viên HUFLIT. Dự án tích hợp đầy đủ các tính năng từ quản lý khách sạn, đặt phòng đến xử lý thanh toán.",
    fullDescriptionEn: "Comprehensive hotel booking management system developed by a HUFLIT student team. The project integrates full features from hotel management and booking to payment processing.",
    image: IMAGES.project2,
    tags: ["Node.js", "React", "MongoDB", "Ant Design", "JWT"],
    features: [
      "Hệ thống xác thực và phân quyền theo vai trò",
      "Quản lý khách sạn và phòng toàn diện",
      "Tính năng đặt phòng và xử lý thanh toán",
      "Giao diện responsive với React và Ant Design",
      "Upload hình ảnh thông qua Cloudinary API",
      "Dashboard quản trị toàn diện"
    ],
    featuresEn: [
      "Role-based authentication and authorization",
      "Comprehensive hotel and room management",
      "Booking and payment processing",
      "Responsive interface with React and Ant Design",
      "Image upload via Cloudinary API",
      "Comprehensive admin dashboard"
    ],
    role: "Full-stack Developer",
    team: "2 thành viên - Sang Vu & Nghia Le (HUFLIT)",
    teamEn: "2 members - Sang Vu & Nghia Le (HUFLIT)",
    duration: "3 tháng",
    durationEn: "3 months",
    github: "https://github.com/Waito3007/WEB-DAT-PHONG.git",
    demo: "https://github.com/Waito3007/WEB-DAT-PHONG.git",
    featured: true,
    caseStudy: {
      problem: "Khách sạn vừa và nhỏ thiếu công cụ đồng bộ lịch phòng, hình ảnh thực tế và phân quyền nhân viên/quản trị.",
      architecture: "React + Ant Design kết hợp backend Node.js/MongoDB, phân quyền JWT đa vai trò và lưu trữ ảnh qua Cloudinary API.",
      impact: "Triển khai đầy đủ luồng tìm phòng, đặt lịch và quản trị lưu trú trong 3 tháng (dự án 2 thành viên tại HUFLIT)."
    },
    caseStudyEn: {
      problem: "Mid-sized hotels lacked unified room availability tracking, rich media galleries, and role-based staff dashboards.",
      architecture: "React + Ant Design frontend connected to Node.js/MongoDB, role-based JWT auth, and Cloudinary image pipeline.",
      impact: "Shipped end-to-end hotel listing, booking, and admin management workflow in 3 months as a 2-person HUFLIT team."
    },
  },
  {
    id: 3,
    title: "Personal Portfolio Website",
    description: "Website portfolio cá nhân hiện đại với thiết kế responsive và hiệu ứng animation mượt mà.",
    descriptionEn: "Modern personal portfolio website with responsive design and smooth animation effects.",
    fullDescription: "Website portfolio cá nhân được xây dựng với React, tích hợp các hiệu ứng animation mượt mà và tối ưu hóa hiệu suất. Website giới thiệu bản thân, các dự án đã thực hiện và kỹ năng lập trình.",
    fullDescriptionEn: "Personal portfolio website built with React, featuring smooth animation effects and performance optimization. Showcases personal info, completed projects, and programming skills.",
    image: IMAGES.project3,
    tags: ["React", "Tailwind CSS", "Framer Motion", "Vercel"],
    features: [
      "Thiết kế responsive hoàn toàn",
      "Hiệu ứng animation mượt mà",
      "Form liên hệ tích hợp email",
      "Tối ưu hóa SEO",
      "Dark/Light mode",
      "Multi-language support"
    ],
    featuresEn: [
      "Fully responsive design",
      "Smooth animation effects",
      "Integrated email contact form",
      "SEO optimization",
      "Dark/Light mode",
      "Multi-language support"
    ],
    role: "Solo Developer",
    team: "1 thành viên - Solo project",
    teamEn: "1 member - Solo project",
    duration: "2 tháng",
    durationEn: "2 months",
    github: "https://github.com/YouAreMyHome/portfolio-Khai.git",
    demo: "https://portfolio-khai-eight.vercel.app",
    featured: true,
    caseStudy: {
      problem: "Cần một website portfolio gọn nhẹ, tải nhanh trên di động với chuyển động mượt và tối ưu SEO cho nhà tuyển dụng.",
      architecture: "React + Tailwind CSS kết hợp Framer Motion, hỗ trợ Dark/Light mode, đa ngôn ngữ và deploy tự động lên Vercel.",
      impact: "Hoàn thành độc lập trong 2 tháng với trải nghiệm nhất quán trên desktop và thiết bị di động."
    },
    caseStudyEn: {
      problem: "Needed a fast, mobile-first portfolio showcasing projects and skills with smooth transitions and strong SEO.",
      architecture: "React + Tailwind CSS paired with Framer Motion, theme toggling, localization, and Vercel edge hosting.",
      impact: "Built solo in 2 months with responsive layouts and streamlined recruiter contact conversion."
    },
  },
  {
    id: 4,
    title: "3D Portfolio Room",
    description: "Website portfolio tương tác 3D isometric xây dựng với React Three Fiber, Zustand và các mini-game retro arcade.",
    descriptionEn: "Interactive 3D isometric portfolio website built with React Three Fiber, Zustand and retro arcade mini-games.",
    fullDescription: "Portfolio cá nhân dạng phòng 3D isometric đầy đủ tính năng: day/night mode, 4 mini-games (Snake, Pong, Dino, Tetris), Music Player, Kanban Board, Gallery Polaroid và Contact Form với EmailJS.",
    fullDescriptionEn: "Full-featured 3D isometric portfolio room: day/night mode, 4 mini-games (Snake, Pong, Dino, Tetris), Music Player, Kanban Board, Polaroid Gallery and Contact Form with EmailJS.",
    image: IMAGES.project4,
    tags: ["React", "Three.js", "React Three Fiber", "Zustand"],
    features: [
      "Interactive 3D room environment",
      "Day/Night mode toggle",
      "Clickable objects with panels",
      "Pixel art aesthetic",
      "Music player integration",
      "Responsive design"
    ],
    featuresEn: [
      "Interactive 3D room environment",
      "Day/Night mode toggle",
      "Clickable objects with panels",
      "Pixel art aesthetic",
      "Music player integration",
      "Responsive design"
    ],
    role: "Solo Developer",
    team: "1 thành viên",
    teamEn: "1 member",
    duration: "Đang phát triển",
    durationEn: "In development",
    github: "https://github.com/YouAreMyHome/portfolio-1",
    demo: "https://www.nghiaroom.cv/",
    featured: true,
    caseStudy: {
      problem: "Portfolio truyền thống dạng cuộn dài khó tạo ấn tượng kỹ thuật về đồ họa thời gian thực, âm thanh và kiến trúc state.",
      architecture: "React Three Fiber + Three.js (InstancedMesh, Flyweight Pool, lazy FX), Zustand slices, Event Bus và Supabase Edge AI.",
      impact: "Tạo không gian 3D tương tác 60 FPS kèm Widow 11 OS, 6 game Arcade, Ban công Đêm, Quick-CV A4 PDF và trợ lý AI song ngữ."
    },
    caseStudyEn: {
      problem: "Traditional static scroll portfolios rarely demonstrate real-time graphics, spatial audio, and scalable client architecture.",
      architecture: "React Three Fiber + Three.js (InstancedMesh, Flyweight Pools, lazy FX), Zustand slices, Event Bus, and Supabase Edge AI.",
      impact: "Built a 60 FPS interactive 3D world featuring Widow 11 OS, 6 TV arcade games, Night Balcony, A4 Quick-CV PDF, and bilingual AI."
    },
  },
]

export const experience = [
  {
    id: 1,
    company: "Freelance",
    position: "Full Stack Developer",
    positionEn: "Full Stack Developer",
    duration: "2023 - Hiện tại",
    durationEn: "2023 - Present",
    description: "Phát triển các dự án web cho khách hàng",
    descriptionEn: "Developing web projects for clients",
    highlights: [
      "Xây dựng nền tảng e-commerce SHN Gear",
      "Phát triển hệ thống đặt phòng khách sạn",
      "Thiết kế và triển khai portfolio websites",
    ],
    highlightsEn: [
      "Built e-commerce platform SHN Gear",
      "Developed hotel booking system",
      "Designed and deployed portfolio websites",
    ],
  },
  {
    id: 2,
    company: "HUFLIT",
    position: "Kỷ niệm đại học — Cử nhân CNTT",
    positionEn: "University Alumni — B.Sc. in IT",
    duration: "2022 - 2026",
    durationEn: "2022 - 2026",
    description: "Quãng thời gian đại học học tập, nghiên cứu CNTT và lưu giữ nhiều kỷ niệm cùng bạn bè",
    descriptionEn: "University years studying Information Technology and building memorable student projects",
    highlights: [
      "Đã tốt nghiệp (GPA: 3.22)",
    ],
    highlightsEn: [
      "Graduated (GPA: 3.22)",
    ],
  },
]

export const awards = [
  {
    id: 1,
    title: "Intermediate SQL Server",
    organization: "DataCamp",
    year: "2025",
    description: "Hoàn thành khóa học Intermediate SQL Server (4 giờ) - Nov 2025",
  },
  {
    id: 2,
    title: "Joining Data in SQL",
    organization: "DataCamp",
    year: "2025",
    description: "Hoàn thành khóa học Joining Data in SQL (4 giờ) - Nov 2025",
  },
  {
    id: 3,
    title: "Intermediate SQL",
    organization: "DataCamp",
    year: "2025",
    description: "Hoàn thành khóa học Intermediate SQL (4 giờ) - Sep 2025",
  },
]

export const education = [
  {
    id: 1,
    school: "Đại học Ngoại Ngữ-Tin Học TP.Hồ Chí Minh (HUFLIT)",
    schoolEn: "Ho Chi Minh City University of Foreign Languages and Information Technology (HUFLIT)",
    degree: "Cử nhân Công nghệ Thông tin",
    degreeEn: "Bachelor of Information Technology",
    duration: "2022 - 2026",
    description: "Chuyên ngành Công nghệ phần mềm, tập trung vào phát triển web",
    descriptionEn: "Software Engineering major, focusing on web development",
    status: "Đã tốt nghiệp",
    statusEn: "Graduated",
    gpa: "3.22",
  },
]


// books đã được tách sang src/data/books.js
// Re-export để backward compatibility với các import cũ
export { books } from './books'
