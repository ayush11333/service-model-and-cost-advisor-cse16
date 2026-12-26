import type { WorkloadInput } from "./types";

export interface WorkloadTemplate {
  id: string;
  label: string;
  tagline: string;
  workload: WorkloadInput;
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    label: "College ERP",
    tagline: "Daytime classes peak, quiet nights, on-campus records",
    workload: {
      name: "ABES College ERP",
      description: "Attendance, grading, timetable, and fee records for students and faculty.",
      users: 3500,
      trafficCurve: [
        15, 10, 8, 8, 12, 20, 45, 95, 220, 380, 420, 360,
        310, 390, 440, 370, 260, 180, 120, 95, 75, 55, 35, 22,
      ],
      storageGb: 800,
      dataOutGb: 450,
      osLevelControl: false,
      dataOnCampus: true,
      communityShared: false,
    },
  },
  {
    id: "food-delivery",
    label: "Food Delivery Startup",
    tagline: "Sharp lunch & dinner spikes, cloud-native mobile backend",
    workload: {
      name: "CampusBite Food Delivery",
      description: "Order placement, live tracking, and kitchen dispatch around meal hours.",
      users: 1200,
      trafficCurve: [
        30, 18, 10, 8, 10, 18, 40, 85, 120, 95, 140, 360,
        520, 480, 210, 130, 150, 240, 460, 620, 580, 340, 160, 75,
      ],
      storageGb: 250,
      dataOutGb: 900,
      osLevelControl: false,
      dataOnCampus: false,
      communityShared: false,
    },
  },
  {
    id: "exam-results",
    label: "Exam Results Portal",
    tagline: "Extreme burst at 10 AM & 2 PM, sensitive university data",
    workload: {
      name: "Semester Result Portal",
      description: "High-concurrency result lookup with strict on-campus database residency.",
      users: 5000,
      trafficCurve: [
        10, 8, 5, 5, 5, 10, 15, 25, 45, 140, 780, 920,
        540, 310, 680, 420, 210, 130, 80, 50, 35, 25, 18, 12,
      ],
      storageGb: 180,
      dataOutGb: 1200,
      osLevelControl: false,
      dataOnCampus: true,
      communityShared: false,
    },
  },
  {
    id: "small-saas",
    label: "Incubation Team CRM",
    tagline: "Small team, low traffic — ideal SaaS economics test",
    workload: {
      name: "Startup Team CRM",
      description: "Lead management, email reminders, and analytics for a 12-person startup.",
      users: 12,
      trafficCurve: [
        2, 2, 1, 1, 1, 2, 4, 8, 18, 32, 40, 38,
        28, 35, 42, 36, 26, 18, 10, 6, 4, 3, 2, 2,
      ],
      storageGb: 40,
      dataOutGb: 60,
      osLevelControl: false,
      dataOnCampus: false,
      communityShared: false,
    },
  },
  {
    id: "ml-inference",
    label: "Custom GPU/OS API",
    tagline: "Steady 24/7 traffic requiring root OS-level control",
    workload: {
      name: "Vision Inspection API",
      description: "Custom Linux kernel modules and native C++ image pipeline.",
      users: 400,
      trafficCurve: [
        220, 215, 210, 215, 225, 240, 255, 270, 285, 290, 295, 290,
        280, 285, 290, 295, 280, 270, 255, 245, 235, 230, 225, 220,
      ],
      storageGb: 1500,
      dataOutGb: 800,
      osLevelControl: true,
      dataOnCampus: false,
      communityShared: false,
    },
  },
];

export const DEFAULT_WORKLOAD: WorkloadInput = WORKLOAD_TEMPLATES[1].workload;
