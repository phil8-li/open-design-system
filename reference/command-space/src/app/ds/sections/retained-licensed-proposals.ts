import { GripDrawing, paperPlaneFilledDrawing } from "../../../components/icons/icon-drawings.ts"
import type { LicensedProposal } from "./licensed-proposal-nodes"
import { reviewedDrawings } from "../../../components/icons/reviewed-drawings.ts"
import { roundedDrawings } from "../../../components/icons/rounded-drawings.ts"

/** Licensed source records plus explicit authored geometric redraws.
 * Upstream nodes/hashes are immutable attribution evidence, not rendered fallback art.
 * Grip and PaperPlaneFilled keep their original geometry by explicit Corrections review. */
export const retainedLicensedProposals = {
  "Archive": {
    "icon": "archive",
    "version": "1.22.0",
    "sha256": "2f8f4f2da7da0d74b83a9f4140411f50be606f06c14f7e4151b986b54fc34608",
    "nodes": [
      [
        "rect",
        {
          "width": "20",
          "height": "5",
          "x": "2",
          "y": "3",
          "rx": "1"
        }
      ],
      [
        "path",
        {
          "d": "M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"
        }
      ],
      [
        "path",
        {
          "d": "M10 12h4"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "CircleDot": {
    "icon": "circle-dot",
    "version": "1.22.0",
    "sha256": "9fe63019f2a856d66e0d680b83f57a020cd242acfb3fa2e85ea13d08fbc69f2e",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "1"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Code2": {
    "icon": "code-xml",
    "version": "1.22.0",
    "sha256": "cd6c36ece1f9214aecaee87a9b09595cdb985f00bab8beb0136ad065ee811bac",
    "nodes": [
      [
        "path",
        {
          "d": "m18 16 4-4-4-4"
        }
      ],
      [
        "path",
        {
          "d": "m6 8-4 4 4 4"
        }
      ],
      [
        "path",
        {
          "d": "m14.5 4-5 16"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "CornerDownLeft": {
    "icon": "corner-down-left",
    "version": "1.22.0",
    "sha256": "524586d0aa59bb7224c5332bf78e8617608c39d8b19625679525f4a5d575a3d1",
    "nodes": [
      [
        "path",
        {
          "d": "M20 4v7a4 4 0 0 1-4 4H4"
        }
      ],
      [
        "path",
        {
          "d": "m9 10-5 5 5 5"
        }
      ]
    ],
    "match": "exact"
  },
  "FileCode2": {
    "icon": "file-code-corner",
    "version": "1.22.0",
    "sha256": "e9db1d5a769d28610a957f979868b41e3ab5159a631fd372f213f21ff7b8a14c",
    "nodes": [
      [
        "path",
        {
          "d": "M4 12.15V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2h-3.35"
        }
      ],
      [
        "path",
        {
          "d": "M14 2v5a1 1 0 0 0 1 1h5"
        }
      ],
      [
        "path",
        {
          "d": "m5 16-3 3 3 3"
        }
      ],
      [
        "path",
        {
          "d": "m9 22 3-3-3-3"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(1.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "FileX2": {
    "icon": "file-x-corner",
    "version": "1.22.0",
    "sha256": "9065c2f7c2a3da7d8f858fd6fdc547010a7be75722ba53f1bc1252dd32a149d4",
    "nodes": [
      [
        "path",
        {
          "d": "M11 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v5"
        }
      ],
      [
        "path",
        {
          "d": "M14 2v5a1 1 0 0 0 1 1h5"
        }
      ],
      [
        "path",
        {
          "d": "m15 17 5 5"
        }
      ],
      [
        "path",
        {
          "d": "m20 17-5 5"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "GitBranch": {
    "icon": "git-branch",
    "version": "1.22.0",
    "sha256": "1c3a751560a731b76457a951b60f6685fd886681ee09ceaf224d2db167f0e4b4",
    "nodes": [
      [
        "path",
        {
          "d": "M15 6a9 9 0 0 0-9 9V3"
        }
      ],
      [
        "circle",
        {
          "cx": "18",
          "cy": "6",
          "r": "3"
        }
      ],
      [
        "circle",
        {
          "cx": "6",
          "cy": "18",
          "r": "3"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "GitFork": {
    "redrawnNodes": reviewedDrawings.GitFork,
    "icon": "git-fork",
    "version": "1.22.0",
    "sha256": "3180c481d9973c7a1f3c56479fc7bba4b24a0dce0824246bcc732bc4af5db735",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "18",
          "r": "3"
        }
      ],
      [
        "circle",
        {
          "cx": "6",
          "cy": "6",
          "r": "3"
        }
      ],
      [
        "circle",
        {
          "cx": "18",
          "cy": "6",
          "r": "3"
        }
      ],
      [
        "path",
        {
          "d": "M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9"
        }
      ],
      [
        "path",
        {
          "d": "M12 12v3"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "GitPullRequest": {
    "icon": "git-pull-request",
    "version": "1.22.0",
    "sha256": "3421d9ce1557cf7891247c6ce15e7a3e3a456127b4bc4cd3605b23e769d9d16b",
    "nodes": [
      [
        "circle",
        {
          "cx": "18",
          "cy": "18",
          "r": "3"
        }
      ],
      [
        "circle",
        {
          "cx": "6",
          "cy": "6",
          "r": "3"
        }
      ],
      [
        "path",
        {
          "d": "M13 6h3a2 2 0 0 1 2 2v7"
        }
      ],
      [
        "line",
        {
          "x1": "6",
          "x2": "6",
          "y1": "9",
          "y2": "21"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "LoaderCircle": {
    "icon": "loader-circle",
    "version": "1.22.0",
    "sha256": "04aac4f332bd33e9dc2bbdc2ff8a62fba54dbe4bdaff287dcb18178b87149360",
    "nodes": [
      [
        "path",
        {
          "d": "M21 12a9 9 0 1 1-6.219-8.56"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "PanelLeft": {
    "redrawnNodes": reviewedDrawings.PanelLeft,
    "icon": "panel-left",
    "version": "1.22.0",
    "sha256": "7ee0079be273be8e5c06c6fd6f4219cc1dce7e05a8dbeda0d887a3079f733c42",
    "nodes": [
      [
        "rect",
        {
          "width": "18",
          "height": "18",
          "x": "3",
          "y": "3",
          "rx": "2"
        }
      ],
      [
        "path",
        {
          "d": "M9 3v18"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "PanelRight": {
    "redrawnNodes": reviewedDrawings.PanelRight,
    "icon": "panel-right",
    "version": "1.22.0",
    "sha256": "82b8212806790c5d38d7d8fca8d576f6966f0c78e059a138d7ee476eee82a08c",
    "nodes": [
      [
        "rect",
        {
          "width": "18",
          "height": "18",
          "x": "3",
          "y": "3",
          "rx": "2"
        }
      ],
      [
        "path",
        {
          "d": "M15 3v18"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "Paperclip": {
    "icon": "paperclip",
    "version": "1.22.0",
    "sha256": "c9d0a2531acdada6000a268eead1e67757d23179bf08684824b9cf1c27f4062d",
    "nodes": [
      [
        "path",
        {
          "d": "m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-0.350 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Table2": {
    "icon": "table-2",
    "version": "1.22.0",
    "sha256": "339b1dc01289cb2498d3fe1032868c90e6b44ec82c4090461128aa14d2cd24c3",
    "nodes": [
      [
        "path",
        {
          "d": "M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "Unplug": {
    "icon": "unplug",
    "version": "1.22.0",
    "sha256": "8c929304d2e497f790f1ad344deb6a98c92d988f8c5e83ec8dd4b450b1923d58",
    "nodes": [
      [
        "path",
        {
          "d": "m19 5 3-3"
        }
      ],
      [
        "path",
        {
          "d": "m2 22 3-3"
        }
      ],
      [
        "path",
        {
          "d": "M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z"
        }
      ],
      [
        "path",
        {
          "d": "M7.5 13.5 10 11"
        }
      ],
      [
        "path",
        {
          "d": "M10.5 16.5 13 14"
        }
      ],
      [
        "path",
        {
          "d": "m12 6 6 6 2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Aperture": {
    "redrawnNodes": reviewedDrawings.Aperture,
    "icon": "camera",
    "version": "1.22.0",
    "sha256": "9e9c6d1e4ffef80cae2d2c6dda09695850777ce9a573703257e94f98f40dcbff",
    "nodes": [
      [
        "path",
        {
          "d": "M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "13",
          "r": "3"
        }
      ]
    ],
    "match": "similar"
  },
  "Briefcase": {
    "redrawnNodes": roundedDrawings.Briefcase,
    "icon": "briefcase-business",
    "version": "1.22.0",
    "sha256": "0161886b805d99539f85b7a6a5e6827ad4d3535852c8120b3d3d0a56df2f671b",
    "nodes": [
      [
        "path",
        {
          "d": "M12 12h.01"
        }
      ],
      [
        "path",
        {
          "d": "M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"
        }
      ],
      [
        "path",
        {
          "d": "M22 13a18.15 18.15 0 0 1-20 0"
        }
      ],
      [
        "rect",
        {
          "width": "20",
          "height": "14",
          "x": "2",
          "y": "6",
          "rx": "2"
        }
      ]
    ],
    "match": "similar"
  },
  "Building2": {
    "redrawnNodes": roundedDrawings.Building2,
    "icon": "building-2",
    "version": "1.22.0",
    "sha256": "100308db89c19e58730299cbdedac76d613a46e9b92006e95ea496e9f3703e0e",
    "nodes": [
      [
        "path",
        {
          "d": "M10 12h4"
        }
      ],
      [
        "path",
        {
          "d": "M10 8h4"
        }
      ],
      [
        "path",
        {
          "d": "M14 21v-3a2 2 0 0 0-4 0v3"
        }
      ],
      [
        "path",
        {
          "d": "M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"
        }
      ],
      [
        "path",
        {
          "d": "M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"
        }
      ]
    ],
    "match": "similar"
  },
  "Bug": {
    "redrawnNodes": reviewedDrawings.Bug,
    "icon": "bug",
    "version": "1.22.0",
    "sha256": "7e952cb7d6d4cbe4a11277c974a3f82673ef002226cbd8e823b9b0bebfe9d434",
    "nodes": [
      [
        "path",
        {
          "d": "M12 20v-9"
        }
      ],
      [
        "path",
        {
          "d": "M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z"
        }
      ],
      [
        "path",
        {
          "d": "M14.12 3.88 16 2"
        }
      ],
      [
        "path",
        {
          "d": "M21 21a4 4 0 0 0-3.81-4"
        }
      ],
      [
        "path",
        {
          "d": "M21 5a4 4 0 0 1-3.55 3.97"
        }
      ],
      [
        "path",
        {
          "d": "M22 13h-4"
        }
      ],
      [
        "path",
        {
          "d": "M3 21a4 4 0 0 1 3.81-4"
        }
      ],
      [
        "path",
        {
          "d": "M3 5a4 4 0 0 0 3.55 3.97"
        }
      ],
      [
        "path",
        {
          "d": "M6 13H2"
        }
      ],
      [
        "path",
        {
          "d": "m8 2 1.88 1.88"
        }
      ],
      [
        "path",
        {
          "d": "M9 7.13V6a3 3 0 1 1 6 0v1.13"
        }
      ]
    ],
    "match": "similar"
  },
  "Calendar": {
    "redrawnNodes": roundedDrawings.Calendar,
    "icon": "calendar-days",
    "version": "1.22.0",
    "sha256": "87457255f69a4eaf0a5015f24ce43a3ab1f3034e483cc819167e6a8b50576d34",
    "nodes": [
      [
        "path",
        {
          "d": "M8 2v4"
        }
      ],
      [
        "path",
        {
          "d": "M16 2v4"
        }
      ],
      [
        "rect",
        {
          "width": "18",
          "height": "18",
          "x": "3",
          "y": "4",
          "rx": "2"
        }
      ],
      [
        "path",
        {
          "d": "M3 10h18"
        }
      ],
      [
        "path",
        {
          "d": "M8 14h.01"
        }
      ],
      [
        "path",
        {
          "d": "M12 14h.01"
        }
      ],
      [
        "path",
        {
          "d": "M16 14h.01"
        }
      ],
      [
        "path",
        {
          "d": "M8 18h.01"
        }
      ],
      [
        "path",
        {
          "d": "M12 18h.01"
        }
      ],
      [
        "path",
        {
          "d": "M16 18h.01"
        }
      ]
    ],
    "match": "similar"
  },
  "ChevronsUpDown": {
    "icon": "arrow-down-up",
    "version": "1.22.0",
    "sha256": "a050212d1aacf98a2cd59121aba5018bac0aeb0e5499b35bd8f3121f2dc62982",
    "nodes": [
      [
        "path",
        {
          "d": "m3 16 4 4 4-4"
        }
      ],
      [
        "path",
        {
          "d": "M7 20V4"
        }
      ],
      [
        "path",
        {
          "d": "m21 8-4-4-4 4"
        }
      ],
      [
        "path",
        {
          "d": "M17 4v16"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "CircleHelp": {
    "icon": "life-buoy",
    "version": "1.22.0",
    "sha256": "11351faa3083674dcb0031400f86bad5ad375ded0f51dea8fc9b78688b668784",
    "match": "similar",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "path",
        {
          "d": "m4.93 4.93 4.24 4.24"
        }
      ],
      [
        "path",
        {
          "d": "m14.83 9.17 4.24-4.24"
        }
      ],
      [
        "path",
        {
          "d": "m14.83 14.83 4.24 4.24"
        }
      ],
      [
        "path",
        {
          "d": "m9.17 14.83-4.24 4.24"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "4"
        }
      ]
    ]
  },
  "Clock": {
    "redrawnNodes": roundedDrawings.Clock,
    "icon": "clock-8",
    "version": "1.22.0",
    "sha256": "057158f74e89794100cbf703c62f0d99c6bdebe196319e5547e7b81fa473c569",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "path",
        {
          "d": "M12 6v6l-4 2"
        }
      ]
    ],
    "match": "similar"
  },
  "CircleAlert": {
    "redrawnNodes": reviewedDrawings.CircleAlert,
    "icon": "circle-alert",
    "version": "1.22.0",
    "sha256": "7437760b017a317601d6057ff1923af8620aff94251b5e716049c3be2ff516e7",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "line",
        {
          "x1": "12",
          "x2": "12",
          "y1": "8",
          "y2": "12"
        }
      ],
      [
        "line",
        {
          "x1": "12",
          "x2": "12.01",
          "y1": "16",
          "y2": "16"
        }
      ]
    ],
    "match": "similar"
  },
  "ArrowLeft": {
    "redrawnNodes": reviewedDrawings.ArrowLeft,
    "icon": "arrow-left",
    "version": "1.22.0",
    "sha256": "9d52f32bcc4516b9d89c8e4f486873cb6abd3bf6e6785a7562f1d0d1c7ed1c80",
    "nodes": [
      [
        "path",
        {
          "d": "m12 19-7-7 7-7"
        }
      ],
      [
        "path",
        {
          "d": "M19 12H5"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-5.143 -5.143) scale(1.4286)",
    "strokeWidth": 1.4
  },
  "ArrowRight": {
    "redrawnNodes": reviewedDrawings.ArrowRight,
    "icon": "arrow-right",
    "version": "1.22.0",
    "sha256": "070b67ecb407f04e71d71b88c3635065166c4f8613b18e1178d7774a89ad5edf",
    "nodes": [
      [
        "path",
        {
          "d": "M5 12h14"
        }
      ],
      [
        "path",
        {
          "d": "m12 5 7 7-7 7"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-5.143 -5.143) scale(1.4286)",
    "strokeWidth": 1.4
  },
  "ArrowUp": {
    "redrawnNodes": reviewedDrawings.ArrowUp,
    "icon": "arrow-up",
    "version": "1.22.0",
    "sha256": "f1a917792ab2322bc3fca39e70390a225b6605b4e4bcfcff9676b14e530b809c",
    "nodes": [
      [
        "path",
        {
          "d": "m5 12 7-7 7 7"
        }
      ],
      [
        "path",
        {
          "d": "M12 19V5"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-5.143 -5.143) scale(1.4286)",
    "strokeWidth": 1.4
  },
  "ArrowUpRight": {
    "redrawnNodes": reviewedDrawings.ArrowUpRight,
    "icon": "arrow-up-right",
    "version": "1.22.0",
    "sha256": "51723b5b339a49bf6b23a995305e3ed5107964f1a4d7a815e4ba45f2e5e8c4e1",
    "nodes": [
      [
        "path",
        {
          "d": "M7 7h10v10"
        }
      ],
      [
        "path",
        {
          "d": "M7 17 17 7"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-12.000 -12.000) scale(2.0000)",
    "strokeWidth": 1
  },
  "AtSign": {
    "redrawnNodes": reviewedDrawings.AtSign,
    "icon": "at-sign",
    "version": "1.22.0",
    "sha256": "0d5ad67e2244a7304ece2d5f50e3b0470415985dded6e4b43294be94dc4f231b",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "4"
        }
      ],
      [
        "path",
        {
          "d": "M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"
        }
      ]
    ],
    "match": "similar"
  },
  "Bell": {
    "icon": "bell",
    "version": "1.22.0",
    "sha256": "726c04330a05b8a58eafd2a96f07cbf514a99f7d8f584378c66474f0148fcfea",
    "nodes": [
      [
        "path",
        {
          "d": "M10.268 21a2 2 0 0 0 3.464 0"
        }
      ],
      [
        "path",
        {
          "d": "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Bookmark": {
    "icon": "bookmark",
    "version": "1.22.0",
    "sha256": "02e1f69b1a238f15ac5ef618b999286dbf5d84e2f00d60199b305d4a0556ef5a",
    "match": "similar",
    "nodes": [
      [
        "path",
        {
          "d": "M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"
        }
      ]
    ]
  },
  "Save": {
    "redrawnNodes": roundedDrawings.Save,
    "icon": "save",
    "version": "1.22.0",
    "sha256": "953def085b52a81d87f6d28d44932e5ed43944dd1bae4457ec87766aa2d92080",
    "nodes": [
      [
        "path",
        {
          "d": "M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"
        }
      ],
      [
        "path",
        {
          "d": "M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"
        }
      ],
      [
        "path",
        {
          "d": "M7 3v4a1 1 0 0 0 1 1h7"
        }
      ]
    ],
    "match": "similar"
  },
  "BookOpen": {
    "icon": "book-open-text",
    "version": "1.22.0",
    "sha256": "f79a88ae8e69405751af3bb3d10bcd67558c35bafab1e02ca490c10e6671f064",
    "match": "similar",
    "nodes": [
      [
        "path",
        {
          "d": "M12 7v14"
        }
      ],
      [
        "path",
        {
          "d": "M16 12h2"
        }
      ],
      [
        "path",
        {
          "d": "M16 8h2"
        }
      ],
      [
        "path",
        {
          "d": "M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"
        }
      ],
      [
        "path",
        {
          "d": "M6 12h2"
        }
      ],
      [
        "path",
        {
          "d": "M6 8h2"
        }
      ]
    ]
  },
  "Check": {
    "redrawnNodes": roundedDrawings.Check,
    "icon": "check",
    "version": "1.22.0",
    "sha256": "bb9b0d4e2ff51a5687999620e3a00967f12dcddf7ef3f25cbfd90a0770fc8715",
    "nodes": [
      [
        "path",
        {
          "d": "M20 6 9 17l-5-5"
        }
      ]
    ],
    "match": "similar"
  },
  "CircleCheck": {
    "redrawnNodes": roundedDrawings.CircleCheck,
    "icon": "circle-check",
    "version": "1.22.0",
    "sha256": "6d6411678fb3bd5b6ad5a7a842675d6b61e40a67839eeeacb3d40b6b2e2bd255",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "path",
        {
          "d": "m9 12 2 2 4-4"
        }
      ]
    ],
    "match": "similar"
  },
  "ChevronDown": {
    "redrawnNodes": reviewedDrawings.ChevronDown,
    "icon": "chevron-down",
    "version": "1.22.0",
    "sha256": "15481caa83d6344c01cba2508351d8ef2bf52ede3d8213598ee38c3fe6f28c77",
    "nodes": [
      [
        "path",
        {
          "d": "m6 9 6 6 6-6"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-8.000 -8.000) scale(1.6667)",
    "strokeWidth": 1.2
  },
  "ChevronLeft": {
    "redrawnNodes": reviewedDrawings.ChevronLeft,
    "icon": "chevron-left",
    "version": "1.22.0",
    "sha256": "0eb9a2a3ec66610edf9d8f8b46f9c5531b1dd46cd087db28393cbccff2649f04",
    "nodes": [
      [
        "path",
        {
          "d": "m15 18-6-6 6-6"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-8.000 -8.000) scale(1.6667)",
    "strokeWidth": 1.2
  },
  "ChevronRight": {
    "redrawnNodes": reviewedDrawings.ChevronRight,
    "icon": "chevron-right",
    "version": "1.22.0",
    "sha256": "b3ec242327451b197e94adfa33984f35a4d6d6d4d2690cc50ac57520c7dccfad",
    "nodes": [
      [
        "path",
        {
          "d": "m9 18 6-6-6-6"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-8.000 -8.000) scale(1.6667)",
    "strokeWidth": 1.2
  },
  "CircleX": {
    "redrawnNodes": roundedDrawings.CircleX,
    "icon": "circle-x",
    "version": "1.22.0",
    "sha256": "e7ae338993d2e8271ce60f1cf2eee27a2c7cdd196d23199cea42b04475c2575c",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "path",
        {
          "d": "m15 9-6 6"
        }
      ],
      [
        "path",
        {
          "d": "m9 9 6 6"
        }
      ]
    ],
    "match": "similar"
  },
  "Compass": {
    "icon": "compass",
    "version": "1.22.0",
    "sha256": "88311ec30f60b9eb54ede0708b818868a34e16f3cb6bc3835792a5881dab3556",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "path",
        {
          "d": "m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "ContactRound": {
    "icon": "circle-user-round",
    "version": "1.22.0",
    "sha256": "eef661e491323bd9ff2593ca9611b1bf60662229646eff26e030b2795172fff0",
    "match": "similar",
    "nodes": [
      [
        "path",
        {
          "d": "M17.925 20.056a6 6 0 0 0-11.851.001"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "11",
          "r": "4"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ]
    ]
  },
  "Copy": {
    "icon": "files",
    "version": "1.22.0",
    "sha256": "a96d1ed358925197e52965dd79c39cd88651cbd8fecbfc7d50dfb4273e9a5f0b",
    "nodes": [
      [
        "path",
        {
          "d": "M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"
        }
      ],
      [
        "path",
        {
          "d": "M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z"
        }
      ],
      [
        "path",
        {
          "d": "M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "CornerUpLeft": {
    "icon": "undo-2",
    "version": "1.22.0",
    "sha256": "d731ca7cfe7431f31591a28efcef03e191f4ff1e28cb89eb07280d8170a1ed19",
    "nodes": [
      [
        "path",
        {
          "d": "M9 14 4 9l5-5"
        }
      ],
      [
        "path",
        {
          "d": "M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-3.000 -3.000) scale(1.2500)",
    "strokeWidth": 1.6
  },
  "Ellipsis": {
    "redrawnNodes": reviewedDrawings.Ellipsis,
    "icon": "ellipsis",
    "version": "1.22.0",
    "sha256": "c4891c24b7da845484764a396ca0d4d9eedad598f5d670ab6920e8e80ac922c2",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "1"
        }
      ],
      [
        "circle",
        {
          "cx": "19",
          "cy": "12",
          "r": "1"
        }
      ],
      [
        "circle",
        {
          "cx": "5",
          "cy": "12",
          "r": "1"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-3.000 -3.000) scale(1.2500)",
    "strokeWidth": 1.6
  },
  "ExternalLink": {
    "icon": "external-link",
    "version": "1.22.0",
    "sha256": "2a1dff472b146c81c2785e7497e289970cc781a73beb8f7da4711118d99fe03d",
    "nodes": [
      [
        "path",
        {
          "d": "M15 3h6v6"
        }
      ],
      [
        "path",
        {
          "d": "M10 14 21 3"
        }
      ],
      [
        "path",
        {
          "d": "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "File": {
    "redrawnNodes": roundedDrawings.File,
    "icon": "file",
    "version": "1.22.0",
    "sha256": "a0faa45c66ac5bd2b55581b8d436d397a4be6a5c611ee93167a3269896a90fe6",
    "nodes": [
      [
        "path",
        {
          "d": "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"
        }
      ],
      [
        "path",
        {
          "d": "M14 2v5a1 1 0 0 0 1 1h5"
        }
      ]
    ],
    "match": "similar"
  },
  "FileText": {
    "redrawnNodes": roundedDrawings.FileText,
    "icon": "file-text",
    "version": "1.22.0",
    "sha256": "f25541ee7a39563c61b127030fd8ab43a51c0f853f4b7c79f444bb05d859674c",
    "nodes": [
      [
        "path",
        {
          "d": "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"
        }
      ],
      [
        "path",
        {
          "d": "M14 2v5a1 1 0 0 0 1 1h5"
        }
      ],
      [
        "path",
        {
          "d": "M10 9H8"
        }
      ],
      [
        "path",
        {
          "d": "M16 13H8"
        }
      ],
      [
        "path",
        {
          "d": "M16 17H8"
        }
      ]
    ],
    "match": "similar"
  },
  "FilePen": {
    "redrawnNodes": roundedDrawings.FilePen,
    "icon": "file-pen",
    "version": "1.22.0",
    "sha256": "0cb63af998d1647712bc5b211cfdba9e5bb4bdab366f832529f0b72af5d01351",
    "nodes": [
      [
        "path",
        {
          "d": "M12.659 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v9.34"
        }
      ],
      [
        "path",
        {
          "d": "M14 2v5a1 1 0 0 0 1 1h5"
        }
      ],
      [
        "path",
        {
          "d": "M10.378 12.622a1 1 0 0 1 3 3.003L8.36 20.637a2 2 0 0 1-.854.506l-2.867.837a.5.5 0 0 1-.62-.62l.836-2.869a2 2 0 0 1 .506-.853z"
        }
      ]
    ],
    "match": "similar"
  },
  "Pencil": {
    "icon": "pencil",
    "version": "1.22.0",
    "sha256": "6356352feb536ebd26db891e47f400a579f20f9366d5c21e75ef31e9543e34c2",
    "nodes": [
      [
        "path",
        {
          "d": "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"
        }
      ],
      [
        "path",
        {
          "d": "m15 5 4 4"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Flag": {
    "redrawnNodes": reviewedDrawings.Flag,
    "icon": "flag",
    "version": "1.22.0",
    "sha256": "e629bc5397fb9784db683c6e756c16c189e68304830e078735b8e0b1a61264c3",
    "nodes": [
      [
        "path",
        {
          "d": "M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"
        }
      ]
    ],
    "match": "similar"
  },
  "FlaskConical": {
    "icon": "flask-conical",
    "version": "1.22.0",
    "sha256": "08ed0659e454a208ee375e3293a96e83a0e1129a125071f8a65281bc7971ea86",
    "nodes": [
      [
        "path",
        {
          "d": "M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"
        }
      ],
      [
        "path",
        {
          "d": "M6.453 15h11.094"
        }
      ],
      [
        "path",
        {
          "d": "M8.5 2h7"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Folder": {
    "redrawnNodes": reviewedDrawings.Folder,
    "icon": "folder",
    "version": "1.22.0",
    "sha256": "2d62556d492282c2a57ba1a0cae3a56210ef013f77123436db6d3e46ac53b278",
    "nodes": [
      [
        "path",
        {
          "d": "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"
        }
      ]
    ],
    "match": "similar"
  },
  "FolderPlus": {
    "redrawnNodes": reviewedDrawings.FolderPlus,
    "icon": "folder-plus",
    "version": "1.22.0",
    "sha256": "aa6081b808cbdde5da2f1addd25f4f4305de1f45fa156a587160e53a63d0565b",
    "nodes": [
      [
        "path",
        {
          "d": "M12 10v6"
        }
      ],
      [
        "path",
        {
          "d": "M9 13h6"
        }
      ],
      [
        "path",
        {
          "d": "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"
        }
      ]
    ],
    "match": "similar"
  },
  "Gauge": {
    "icon": "circle-gauge",
    "version": "1.22.0",
    "sha256": "7f487fc98982a87d1290e0a6494546ca6175f0a52bf05625c17ce8ea6336cd9a",
    "nodes": [
      [
        "path",
        {
          "d": "M15.6 2.7a10 10 0 1 0 5.7 5.7"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "2"
        }
      ],
      [
        "path",
        {
          "d": "M13.4 10.6 19 5"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Globe": {
    "redrawnNodes": reviewedDrawings.Globe,
    "icon": "earth",
    "version": "1.22.0",
    "sha256": "97bdd41371118a92165a1051785e0198ff8354d6f5ad85d5847fc324f737edde",
    "nodes": [
      [
        "path",
        {
          "d": "M21.54 15H17a2 2 0 0 0-2 2v4.54"
        }
      ],
      [
        "path",
        {
          "d": "M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"
        }
      ],
      [
        "path",
        {
          "d": "M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Grip": {
    "redrawnNodes": [["g", { fill: GripDrawing.rootFill, stroke: "none" }, GripDrawing.nodes]],
    "icon": "grip-vertical",
    "version": "1.22.0",
    "sha256": "a5e94c8164c07a2c3e81c61baa98827194a5573f757a725f2f1f46f301f8ef47",
    "nodes": [
      [
        "circle",
        {
          "cx": "9",
          "cy": "12",
          "r": "1"
        }
      ],
      [
        "circle",
        {
          "cx": "9",
          "cy": "5",
          "r": "1"
        }
      ],
      [
        "circle",
        {
          "cx": "9",
          "cy": "19",
          "r": "1"
        }
      ],
      [
        "circle",
        {
          "cx": "15",
          "cy": "12",
          "r": "1"
        }
      ],
      [
        "circle",
        {
          "cx": "15",
          "cy": "5",
          "r": "1"
        }
      ],
      [
        "circle",
        {
          "cx": "15",
          "cy": "19",
          "r": "1"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-3.000 -3.000) scale(1.2500)",
    "strokeWidth": 1.6
  },
  "Hand": {
    "redrawnNodes": reviewedDrawings.Hand,
    "icon": "hand",
    "version": "1.22.0",
    "sha256": "fac2d9c0ee890dbdcb47ffbb0d75ae612968b0644b60b72a0ce5eed3aa162339",
    "nodes": [
      [
        "path",
        {
          "d": "M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"
        }
      ],
      [
        "path",
        {
          "d": "M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"
        }
      ],
      [
        "path",
        {
          "d": "M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"
        }
      ],
      [
        "path",
        {
          "d": "M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.109 0.060) scale(0.9950)",
    "strokeWidth": 2.01
  },
  "Heart": {
    "icon": "heart",
    "version": "1.22.0",
    "sha256": "b6b6f4230a945f20407f3c35bda0646c7ab55688099b667c8aba92e22ef5e6e0",
    "match": "similar",
    "nodes": [
      [
        "path",
        {
          "d": "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"
        }
      ]
    ]
  },
  "History": {
    "icon": "history",
    "version": "1.22.0",
    "sha256": "df52801dedbab21e029488a9368c5650dd1ebb383ff691aebdb75369ef31b2cd",
    "nodes": [
      [
        "path",
        {
          "d": "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
        }
      ],
      [
        "path",
        {
          "d": "M3 3v5h5"
        }
      ],
      [
        "path",
        {
          "d": "M12 7v5l4 2"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "Home": {
    "redrawnNodes": reviewedDrawings.Home,
    "icon": "house",
    "version": "1.22.0",
    "sha256": "f73c1ff4532ab9cff5d35b92db7d37d738841cddfd5d175a07f735e7453a33ec",
    "match": "similar",
    "nodes": [
      [
        "path",
        {
          "d": "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"
        }
      ],
      [
        "path",
        {
          "d": "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
        }
      ]
    ]
  },
  "Image": {
    "icon": "image",
    "version": "1.22.0",
    "sha256": "13938e0b44b3d532649640ca1fcd8df0346a3ed7c325b53a944677d62e0590b7",
    "nodes": [
      [
        "rect",
        {
          "width": "18",
          "height": "18",
          "x": "3",
          "y": "3",
          "rx": "2",
          "ry": "2"
        }
      ],
      [
        "circle",
        {
          "cx": "9",
          "cy": "9",
          "r": "2"
        }
      ],
      [
        "path",
        {
          "d": "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "Info": {
    "icon": "info",
    "version": "1.22.0",
    "sha256": "e191f9488e815a8be1a11ecc1da402d0d99da3abe65442ab4a5ae79c324fa35a",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "path",
        {
          "d": "M12 16v-4"
        }
      ],
      [
        "path",
        {
          "d": "M12 8h.01"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Layers3": {
    "redrawnNodes": roundedDrawings.Layers3,
    "icon": "layers",
    "version": "1.22.0",
    "sha256": "9347503be6a01db440c37b1d505540f9e4e7867da4f8aae53e289e122d2f37d8",
    "nodes": [
      [
        "path",
        {
          "d": "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"
        }
      ],
      [
        "path",
        {
          "d": "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"
        }
      ],
      [
        "path",
        {
          "d": "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"
        }
      ]
    ],
    "match": "similar"
  },
  "Lightbulb": {
    "redrawnNodes": reviewedDrawings.Lightbulb,
    "icon": "lightbulb",
    "version": "1.22.0",
    "sha256": "f779a242b4727d03ffc740905a6dd20c18d6483e6a29fb3dde9eef2d46aac18b",
    "nodes": [
      [
        "path",
        {
          "d": "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"
        }
      ],
      [
        "path",
        {
          "d": "M9 18h6"
        }
      ],
      [
        "path",
        {
          "d": "M10 22h4"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Link2": {
    "icon": "link-2",
    "version": "1.22.0",
    "sha256": "9d39d9474440cdd7a2635daa1802646ef742db3a41dc03f655cb2c188bf7006d",
    "nodes": [
      [
        "path",
        {
          "d": "M9 17H7A5 5 0 0 1 7 7h2"
        }
      ],
      [
        "path",
        {
          "d": "M15 7h2a5 5 0 1 1 0 10h-2"
        }
      ],
      [
        "line",
        {
          "x1": "8",
          "x2": "16",
          "y1": "12",
          "y2": "12"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "ListCollapse": {
    "icon": "shrink",
    "version": "1.22.0",
    "sha256": "cfd6e019cb2c53b26c59a102d8887ced8b2580645dbbcf86e04c4aa0eb51552c",
    "nodes": [
      [
        "path",
        {
          "d": "m15 15 6 6m-6-6v4.8m0-4.8h4.8"
        }
      ],
      [
        "path",
        {
          "d": "M9 19.8V15m0 0H4.2M9 15l-6 6"
        }
      ],
      [
        "path",
        {
          "d": "M15 4.2V9m0 0h4.8M15 9l6-6"
        }
      ],
      [
        "path",
        {
          "d": "M9 4.2V9m0 0H4.2M9 9 3 3"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "Lock": {
    "redrawnNodes": reviewedDrawings.Lock,
    "icon": "lock-keyhole",
    "version": "1.22.0",
    "sha256": "b12acbddb77aec095e143fac48fbb0c63d97fea3f225cea482a369913b1fa400",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "16",
          "r": "1"
        }
      ],
      [
        "rect",
        {
          "x": "3",
          "y": "10",
          "width": "18",
          "height": "12",
          "rx": "2"
        }
      ],
      [
        "path",
        {
          "d": "M7 10V7a5 5 0 0 1 10 0v3"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Mail": {
    "icon": "mail",
    "version": "1.22.0",
    "sha256": "260206ab9098ce64649044a6398e45631ca846ab39ddb1da1c78814d7e33c455",
    "nodes": [
      [
        "path",
        {
          "d": "m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"
        }
      ],
      [
        "rect",
        {
          "x": "2",
          "y": "4",
          "width": "20",
          "height": "16",
          "rx": "2"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Map": {
    "icon": "map",
    "version": "1.22.0",
    "sha256": "2b6fc2cb94f47a6ae4b6fd9b73cc7e6bca64d172a360dc2370dfe16fb069e5c7",
    "nodes": [
      [
        "path",
        {
          "d": "M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"
        }
      ],
      [
        "path",
        {
          "d": "M15 5.764v15"
        }
      ],
      [
        "path",
        {
          "d": "M9 3.236v15"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "MapPin": {
    "icon": "map-pin",
    "version": "1.22.0",
    "sha256": "e3a8b26cceca4c8579cefb8ea1cb983f2d47e0d4eb6ed567074d4c58ef84cc44",
    "nodes": [
      [
        "path",
        {
          "d": "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "10",
          "r": "3"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Menu": {
    "redrawnNodes": reviewedDrawings.Menu,
    "icon": "menu",
    "version": "1.22.0",
    "sha256": "6245922b9cfd93f7d8f111a6f992763a67beb48655a08a841fa1c007a6b8cbaa",
    "nodes": [
      [
        "path",
        {
          "d": "M4 5h16"
        }
      ],
      [
        "path",
        {
          "d": "M4 12h16"
        }
      ],
      [
        "path",
        {
          "d": "M4 19h16"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-3.000 -3.000) scale(1.2500)",
    "strokeWidth": 1.6
  },
  "MessageCircle": {
    "redrawnNodes": roundedDrawings.MessageCircle,
    "icon": "message-circle",
    "version": "1.22.0",
    "sha256": "11f116cd75cf43d421841bc6b250c6c83dee6cae8e9017d62f4c234a3e96a75c",
    "nodes": [
      [
        "path",
        {
          "d": "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"
        }
      ]
    ],
    "match": "similar"
  },
  "Minus": {
    "icon": "minus",
    "version": "1.22.0",
    "sha256": "af8148c726eebb330ebbd867f768bb2d81c32450c7dce5f0c096bb727901abee",
    "nodes": [
      [
        "path",
        {
          "d": "M5 12h14"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-5.143 -5.143) scale(1.4286)",
    "strokeWidth": 1.4
  },
  "MinusCircle": {
    "icon": "circle-minus",
    "version": "1.22.0",
    "sha256": "079339bf4dbae4a61dfff4f2a3b8ecde0c17b6ad0286b23db7bde563f449bde8",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "path",
        {
          "d": "M8 12h8"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Moon": {
    "icon": "moon",
    "version": "1.22.0",
    "sha256": "4ac1f8985bd0bf53426ac84bfdf572ed0f544e5155d7469616981459bf6c398a",
    "nodes": [
      [
        "path",
        {
          "d": "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "Move": {
    "icon": "move",
    "version": "1.22.0",
    "sha256": "89a15da9abefc27d7812e8511072275480f2f569207ce79fa7ed4d027c051d62",
    "match": "similar",
    "nodes": [
      [
        "path",
        {
          "d": "M12 2v20"
        }
      ],
      [
        "path",
        {
          "d": "m15 19-3 3-3-3"
        }
      ],
      [
        "path",
        {
          "d": "m19 9 3 3-3 3"
        }
      ],
      [
        "path",
        {
          "d": "M2 12h20"
        }
      ],
      [
        "path",
        {
          "d": "m5 9-3 3 3 3"
        }
      ],
      [
        "path",
        {
          "d": "m9 5 3-3 3 3"
        }
      ]
    ]
  },
  "Music2": {
    "redrawnNodes": reviewedDrawings.Music2,
    "icon": "music",
    "version": "1.22.0",
    "sha256": "91709c96786e0e65fa0af08ff390657a01d7232a9a15ba3b86cdc212ecfab1da",
    "nodes": [
      [
        "path",
        {
          "d": "M9 18V5l12-2v13"
        }
      ],
      [
        "circle",
        {
          "cx": "6",
          "cy": "18",
          "r": "3"
        }
      ],
      [
        "circle",
        {
          "cx": "18",
          "cy": "16",
          "r": "3"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "Palette": {
    "icon": "palette",
    "version": "1.22.0",
    "sha256": "c733cb1a4cdbcebc3cb46b58e412502f5f82625feb4ceba8a537e789bf7a7c01",
    "nodes": [
      [
        "path",
        {
          "d": "M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"
        }
      ],
      [
        "circle",
        {
          "cx": "13.5",
          "cy": "6.5",
          "r": ".5",
          "fill": "currentColor"
        }
      ],
      [
        "circle",
        {
          "cx": "17.5",
          "cy": "10.5",
          "r": ".5",
          "fill": "currentColor"
        }
      ],
      [
        "circle",
        {
          "cx": "6.5",
          "cy": "12.5",
          "r": ".5",
          "fill": "currentColor"
        }
      ],
      [
        "circle",
        {
          "cx": "8.5",
          "cy": "7.5",
          "r": ".5",
          "fill": "currentColor"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Phone": {
    "redrawnNodes": roundedDrawings.Phone,
    "icon": "phone",
    "version": "1.22.0",
    "sha256": "71560ef07b3f3c545f5aeeba0ee9ecace5007119a802cad9f3c791ebb2892175",
    "nodes": [
      [
        "path",
        {
          "d": "M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"
        }
      ]
    ],
    "match": "similar"
  },
  "Smartphone": {
    "redrawnNodes": roundedDrawings.Smartphone,
    "icon": "smartphone",
    "version": "1.22.0",
    "sha256": "0064b70db61ae3d400b7486f9c9ed41476d54b37251c96488130b8d5fbf337cc",
    "nodes": [
      [
        "rect",
        {
          "width": "14",
          "height": "20",
          "x": "5",
          "y": "2",
          "rx": "2",
          "ry": "2"
        }
      ],
      [
        "path",
        {
          "d": "M12 18h.01"
        }
      ]
    ],
    "match": "similar"
  },
  "Play": {
    "icon": "play",
    "version": "1.22.0",
    "sha256": "3ae20b03b51aa4ba6024a2391e1c23ce729c673dafe3a586c7da242fe8aa94ab",
    "nodes": [
      [
        "path",
        {
          "d": "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-2.444 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "PlayCircle": {
    "icon": "circle-play",
    "version": "1.22.0",
    "sha256": "7757e412881f8e8c5b5a30e2826f825cb4624e335d279f66764fa286f5f7f45f",
    "nodes": [
      [
        "path",
        {
          "d": "M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Presentation": {
    "redrawnNodes": roundedDrawings.Presentation,
    "icon": "presentation",
    "version": "1.22.0",
    "sha256": "d4c89ba9bcf156191b1d2a090dff47afe4623687ad7e57ffd30e10cdb1e8a564",
    "nodes": [
      [
        "path",
        {
          "d": "M2 3h20"
        }
      ],
      [
        "path",
        {
          "d": "M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"
        }
      ],
      [
        "path",
        {
          "d": "m7 21 5-5 5 5"
        }
      ]
    ],
    "match": "similar"
  },
  "RefreshCw": {
    "icon": "rotate-cw",
    "version": "1.22.0",
    "sha256": "ff9c72804372171f4a9c72b960f486664202f59860efb64a86cf3e98975cd5ee",
    "nodes": [
      [
        "path",
        {
          "d": "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"
        }
      ],
      [
        "path",
        {
          "d": "M21 3v5h-5"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "RotateCcw": {
    "icon": "rotate-ccw",
    "version": "1.22.0",
    "sha256": "f07b694c70df5d2d557a9edcebdaa2d7eda828ac7c6732c0c774e6a447f8030d",
    "nodes": [
      [
        "path",
        {
          "d": "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
        }
      ],
      [
        "path",
        {
          "d": "M3 3v5h5"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "Route": {
    "icon": "map-pinned",
    "version": "1.22.0",
    "sha256": "d18daa7649351a4bfb4892cd7f71530f7dc5b738185d325c4e432a08db729a16",
    "nodes": [
      [
        "path",
        {
          "d": "M18 8c0 3.613-3.869 7.429-5.393 8.795a1 1 0 0 1-1.214 0C9.87 15.429 6 11.613 6 8a6 6 0 0 1 12 0"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "8",
          "r": "2"
        }
      ],
      [
        "path",
        {
          "d": "M8.714 14h-3.71a1 1 0 0 0-.948.683l-2.004 6A1 1 0 0 0 3 22h18a1 1 0 0 0 .948-1.316l-2-6a1 1 0 0 0-.949-.684h-3.712"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Rows3": {
    "redrawnNodes": reviewedDrawings.Rows3,
    "icon": "rows-3",
    "version": "1.22.0",
    "sha256": "b0770d97fa035e41bcf8a4dc507574145d40f437b574bda0b95ceb5824b4e37f",
    "nodes": [
      [
        "rect",
        {
          "width": "18",
          "height": "18",
          "x": "3",
          "y": "3",
          "rx": "2"
        }
      ],
      [
        "path",
        {
          "d": "M21 9H3"
        }
      ],
      [
        "path",
        {
          "d": "M21 15H3"
        }
      ]
    ],
    "match": "similar"
  },
  "Search": {
    "icon": "search",
    "version": "1.22.0",
    "sha256": "e5c2df8b82aa7de8670669f551be43e900b29d6d9a0b8a0475a3078938f339f9",
    "nodes": [
      [
        "path",
        {
          "d": "m21 21-4.34-4.34"
        }
      ],
      [
        "circle",
        {
          "cx": "11",
          "cy": "11",
          "r": "8"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "Share": {
    "icon": "share",
    "version": "1.22.0",
    "sha256": "46c62ed5d4d1583f4ac07d2a0f7fc74cc8cd3cd0a1206d9b06cc413b13c3cba6",
    "nodes": [
      [
        "path",
        {
          "d": "M12 2v13"
        }
      ],
      [
        "path",
        {
          "d": "m16 6-4-4-4 4"
        }
      ],
      [
        "path",
        {
          "d": "M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "ShieldAlert": {
    "redrawnNodes": roundedDrawings.ShieldAlert,
    "icon": "shield-alert",
    "version": "1.22.0",
    "sha256": "a6d1a08afc03c30f5db4ab6e596b30b939ca1761ee39bb613ec26cadcc7cd3e2",
    "nodes": [
      [
        "path",
        {
          "d": "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
        }
      ],
      [
        "path",
        {
          "d": "M12 8v4"
        }
      ],
      [
        "path",
        {
          "d": "M12 16h.01"
        }
      ]
    ],
    "match": "similar"
  },
  "TriangleAlert": {
    "redrawnNodes": roundedDrawings.TriangleAlert,
    "icon": "triangle-alert",
    "version": "1.22.0",
    "sha256": "ea023da6250665105d5abee3c8b5cd02e557efe088584829a595b9b55ba821e5",
    "nodes": [
      [
        "path",
        {
          "d": "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"
        }
      ],
      [
        "path",
        {
          "d": "M12 9v4"
        }
      ],
      [
        "path",
        {
          "d": "M12 17h.01"
        }
      ]
    ],
    "match": "similar"
  },
  "ShieldCheck": {
    "icon": "shield-check",
    "version": "1.22.0",
    "sha256": "228bd6db10a36b74f263e4e0ecb51ba01db7d5d5db574afc617171bb50d1345b",
    "nodes": [
      [
        "path",
        {
          "d": "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
        }
      ],
      [
        "path",
        {
          "d": "m9 12 2 2 4-4"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Smile": {
    "redrawnNodes": reviewedDrawings.Smile,
    "icon": "smile",
    "version": "1.22.0",
    "sha256": "acfd48247aa2aef70a42632745926872ce8ba130fe5618b2c12444c555e5a229",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "path",
        {
          "d": "M8 14s1.5 2 4 2 4-2 4-2"
        }
      ],
      [
        "line",
        {
          "x1": "9",
          "x2": "9.01",
          "y1": "9",
          "y2": "9"
        }
      ],
      [
        "line",
        {
          "x1": "15",
          "x2": "15.01",
          "y1": "9",
          "y2": "9"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "SmilePlus": {
    "redrawnNodes": reviewedDrawings.SmilePlus,
    "icon": "smile-plus",
    "version": "1.22.0",
    "sha256": "de111e00bdb1713a7d3b8e48d50fca1413338856c6d1a89c269775ea8f147b8e",
    "nodes": [
      [
        "path",
        {
          "d": "M22 11v1a10 10 0 1 1-9-10"
        }
      ],
      [
        "path",
        {
          "d": "M8 14s1.5 2 4 2 4-2 4-2"
        }
      ],
      [
        "line",
        {
          "x1": "9",
          "x2": "9.01",
          "y1": "9",
          "y2": "9"
        }
      ],
      [
        "line",
        {
          "x1": "15",
          "x2": "15.01",
          "y1": "9",
          "y2": "9"
        }
      ],
      [
        "path",
        {
          "d": "M16 5h6"
        }
      ],
      [
        "path",
        {
          "d": "M19 2v6"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.060 0.109) scale(0.9950)",
    "strokeWidth": 2.01
  },
  "SquarePen": {
    "redrawnNodes": reviewedDrawings.SquarePen,
    "icon": "square-pen",
    "version": "1.22.0",
    "sha256": "133fb28d889a5762973cb6705445833752a6da4a037e376a31be51a82fc02809",
    "nodes": [
      [
        "path",
        {
          "d": "M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
        }
      ],
      [
        "path",
        {
          "d": "M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.158 -0.105) scale(1.0526)",
    "strokeWidth": 1.9
  },
  "Sun": {
    "icon": "sun",
    "version": "1.22.0",
    "sha256": "f9f458f0643cc0ea8645d46886e6866b697e6e2d8a66109235e00fa948c90206",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "4"
        }
      ],
      [
        "path",
        {
          "d": "M12 2v2"
        }
      ],
      [
        "path",
        {
          "d": "M12 20v2"
        }
      ],
      [
        "path",
        {
          "d": "m4.93 4.93 1.41 1.41"
        }
      ],
      [
        "path",
        {
          "d": "m17.66 17.66 1.41 1.41"
        }
      ],
      [
        "path",
        {
          "d": "M2 12h2"
        }
      ],
      [
        "path",
        {
          "d": "M20 12h2"
        }
      ],
      [
        "path",
        {
          "d": "m6.34 17.66-1.41 1.41"
        }
      ],
      [
        "path",
        {
          "d": "m19.07 4.93-1.41 1.41"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Target": {
    "icon": "crosshair",
    "version": "1.22.0",
    "sha256": "9d6d7683cf7b41327ffa751d78ed04453fa0ff98bcbe8b86a9d6a2137c092f35",
    "nodes": [
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "10"
        }
      ],
      [
        "line",
        {
          "x1": "22",
          "x2": "18",
          "y1": "12",
          "y2": "12"
        }
      ],
      [
        "line",
        {
          "x1": "6",
          "x2": "2",
          "y1": "12",
          "y2": "12"
        }
      ],
      [
        "line",
        {
          "x1": "12",
          "x2": "12",
          "y1": "6",
          "y2": "2"
        }
      ],
      [
        "line",
        {
          "x1": "12",
          "x2": "12",
          "y1": "22",
          "y2": "18"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "ThumbsDown": {
    "icon": "thumbs-down",
    "version": "1.22.0",
    "sha256": "ef46e5648f75c4a026a4765795a9cd3cef8e2b67812062c8a1f6747d02b2d571",
    "nodes": [
      [
        "path",
        {
          "d": "M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"
        }
      ],
      [
        "path",
        {
          "d": "M17 14V2"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-0.100 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "ThumbsUp": {
    "icon": "thumbs-up",
    "version": "1.22.0",
    "sha256": "9b76876e31e257665d16832a5b4504eec14c3c9a559ae035b9cfed6037e61b0f",
    "nodes": [
      [
        "path",
        {
          "d": "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"
        }
      ],
      [
        "path",
        {
          "d": "M7 10v12"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.100 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Trash2": {
    "icon": "trash",
    "version": "1.22.0",
    "sha256": "37494b611fe7c2542688bb13441ff837dad043b54a06b267768ad706cd8a2f09",
    "nodes": [
      [
        "path",
        {
          "d": "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"
        }
      ],
      [
        "path",
        {
          "d": "M3 6h18"
        }
      ],
      [
        "path",
        {
          "d": "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "UploadCloud": {
    "redrawnNodes": roundedDrawings.UploadCloud,
    "icon": "cloud-upload",
    "version": "1.22.0",
    "sha256": "487780c1a7f13c833df210020d06e3b329bc87b164edfc1166bb1407273c0835",
    "nodes": [
      [
        "path",
        {
          "d": "M12 13v8"
        }
      ],
      [
        "path",
        {
          "d": "M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"
        }
      ],
      [
        "path",
        {
          "d": "m8 17 4-4 4 4"
        }
      ]
    ],
    "match": "similar"
  },
  "Users": {
    "icon": "users",
    "version": "1.22.0",
    "sha256": "bc502b74d04473669225f46a074a45bc6a0e86832720e929d2aa84cfdac34f95",
    "nodes": [
      [
        "path",
        {
          "d": "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
        }
      ],
      [
        "path",
        {
          "d": "M16 3.128a4 4 0 0 1 0 7.744"
        }
      ],
      [
        "path",
        {
          "d": "M22 21v-2a4 4 0 0 0-3-3.87"
        }
      ],
      [
        "circle",
        {
          "cx": "9",
          "cy": "7",
          "r": "4"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "WifiOff": {
    "icon": "wifi-off",
    "version": "1.22.0",
    "sha256": "a665f0ed4e36ed76db239d124d3c077fa31cf4a43c9fbb8d1aec65eb4fa5b4a7",
    "nodes": [
      [
        "path",
        {
          "d": "M12 20h.01"
        }
      ],
      [
        "path",
        {
          "d": "M8.5 16.429a5 5 0 0 1 7 0"
        }
      ],
      [
        "path",
        {
          "d": "M5 12.859a10 10 0 0 1 5.17-2.69"
        }
      ],
      [
        "path",
        {
          "d": "M19 12.859a10 10 0 0 0-2.007-1.523"
        }
      ],
      [
        "path",
        {
          "d": "M2 8.82a15 15 0 0 1 4.177-2.643"
        }
      ],
      [
        "path",
        {
          "d": "M22 8.82a15 15 0 0 0-11.288-3.764"
        }
      ],
      [
        "path",
        {
          "d": "m2 2 20 20"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "X": {
    "redrawnNodes": reviewedDrawings.X,
    "icon": "x",
    "version": "1.22.0",
    "sha256": "e5b66b89fed6653833ec26b37e427e93f41cac8b624f13c78ad6dd0d87f77828",
    "nodes": [
      [
        "path",
        {
          "d": "M18 6 6 18"
        }
      ],
      [
        "path",
        {
          "d": "m6 6 12 12"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-8.000 -8.000) scale(1.6667)",
    "strokeWidth": 1.2
  },
  "CircleStop": {
    "icon": "square",
    "version": "1.22.0",
    "sha256": "0a221feea1de1873077aa071393c3363c38bed6539866b04c0774bda4b5a820e",
    "match": "similar",
    "nodes": [
      [
        "rect",
        {
          "width": "18",
          "height": "18",
          "x": "3",
          "y": "3",
          "rx": "2"
        }
      ]
    ],
    "fill": "currentColor"
  },
  "Power": {
    "redrawnNodes": roundedDrawings.Power,
    "icon": "power",
    "version": "1.22.0",
    "sha256": "78416cfcccbc410b630131c0314b02bae51c22702d7a90ba5397f3743027d832",
    "nodes": [
      [
        "path",
        {
          "d": "M12 2v10"
        }
      ],
      [
        "path",
        {
          "d": "M18.4 6.6a9 9 0 1 1-12.77.04"
        }
      ]
    ],
    "match": "similar"
  },
  "Square": {
    "redrawnNodes": roundedDrawings.Square,
    "icon": "square",
    "version": "1.22.0",
    "sha256": "0a221feea1de1873077aa071393c3363c38bed6539866b04c0774bda4b5a820e",
    "nodes": [
      [
        "rect",
        {
          "width": "18",
          "height": "18",
          "x": "3",
          "y": "3",
          "rx": "2"
        }
      ]
    ],
    "match": "similar"
  },
  "Columns2": {
    "redrawnNodes": roundedDrawings.Columns2,
    "icon": "panels-left-bottom",
    "version": "1.22.0",
    "sha256": "996769d9f80b9e8e64d45405f55240a3cbf7ce3fd56a7824f519a60e91e93a3b",
    "nodes": [
      [
        "rect",
        {
          "width": "18",
          "height": "18",
          "x": "3",
          "y": "3",
          "rx": "2"
        }
      ],
      [
        "path",
        {
          "d": "M9 3v18"
        }
      ],
      [
        "path",
        {
          "d": "M9 15h12"
        }
      ]
    ],
    "match": "similar"
  },
  "LayoutTemplate": {
    "redrawnNodes": roundedDrawings.LayoutTemplate,
    "icon": "panels-top-left",
    "version": "1.22.0",
    "sha256": "f60f102bef0d8ec1bb5150c6829e343b3a8c5af029468b3085eac091f8ce2503",
    "nodes": [
      [
        "rect",
        {
          "width": "18",
          "height": "18",
          "x": "3",
          "y": "3",
          "rx": "2"
        }
      ],
      [
        "path",
        {
          "d": "M3 9h18"
        }
      ],
      [
        "path",
        {
          "d": "M9 21V9"
        }
      ]
    ],
    "match": "similar"
  },
  "Settings": {
    "redrawnNodes": roundedDrawings.Settings,
    "icon": "settings",
    "version": "1.22.0",
    "sha256": "883bf0efe3b86cda79e73fa3cc2a18e550552a78a011a02f7d5b7bafc583ca2a",
    "nodes": [
      [
        "path",
        {
          "d": "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "3"
        }
      ]
    ],
    "match": "similar"
  },
  "Pin": {
    "redrawnNodes": reviewedDrawings.Pin,
    "icon": "pin",
    "version": "1.22.0",
    "sha256": "7ab9e36ddbf8de180445231a1431f479c3d96968ae39195cb94e46823e0baeb7",
    "nodes": [
      [
        "path",
        {
          "d": "M12 17v5"
        }
      ],
      [
        "path",
        {
          "d": "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "PinOff": {
    "redrawnNodes": reviewedDrawings.PinOff,
    "icon": "pin-off",
    "version": "1.22.0",
    "sha256": "60e373b0d5730a8341af6660c217cf2e1a05a7986016dfca646559b313e45ff0",
    "nodes": [
      [
        "path",
        {
          "d": "M12 17v5"
        }
      ],
      [
        "path",
        {
          "d": "M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89"
        }
      ],
      [
        "path",
        {
          "d": "m2 2 20 20"
        }
      ],
      [
        "path",
        {
          "d": "M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.000) scale(1.0000)",
    "strokeWidth": 2
  },
  "Star": {
    "icon": "star",
    "version": "1.22.0",
    "sha256": "5dbdbf405053ad3cd3e4341bdbf43191c7fdd0477d8c5c6ee5b9e509a36fd40b",
    "nodes": [
      [
        "path",
        {
          "d": "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(0.000 0.450) scale(1.0000)",
    "strokeWidth": 2
  },
  "QrCode": {
    "redrawnNodes": reviewedDrawings.QrCode,
    "icon": "scan-qr-code",
    "version": "1.22.0",
    "sha256": "c17394da54e0e4a69b4628b8f7c79cf316f4723475537f35ab8b34d298f130e1",
    "nodes": [
      [
        "path",
        {
          "d": "M17 12v4a1 1 0 0 1-1 1h-4"
        }
      ],
      [
        "path",
        {
          "d": "M17 3h2a2 2 0 0 1 2 2v2"
        }
      ],
      [
        "path",
        {
          "d": "M17 8V7"
        }
      ],
      [
        "path",
        {
          "d": "M21 17v2a2 2 0 0 1-2 2h-2"
        }
      ],
      [
        "path",
        {
          "d": "M3 7V5a2 2 0 0 1 2-2h2"
        }
      ],
      [
        "path",
        {
          "d": "M7 17h.01"
        }
      ],
      [
        "path",
        {
          "d": "M7 21H5a2 2 0 0 1-2-2v-2"
        }
      ],
      [
        "rect",
        {
          "x": "7",
          "y": "7",
          "width": "5",
          "height": "5",
          "rx": "1"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "Blocks": {
    "redrawnNodes": reviewedDrawings.Blocks,
    "icon": "layout-grid",
    "version": "1.22.0",
    "sha256": "1651811cc51d7fee864835b75039908601f3b8dd741d513146f8e71edf575f87",
    "nodes": [
      [
        "rect",
        {
          "width": "7",
          "height": "7",
          "x": "3",
          "y": "3",
          "rx": "1"
        }
      ],
      [
        "rect",
        {
          "width": "7",
          "height": "7",
          "x": "14",
          "y": "3",
          "rx": "1"
        }
      ],
      [
        "rect",
        {
          "width": "7",
          "height": "7",
          "x": "14",
          "y": "14",
          "rx": "1"
        }
      ],
      [
        "rect",
        {
          "width": "7",
          "height": "7",
          "x": "3",
          "y": "14",
          "rx": "1"
        }
      ]
    ],
    "match": "similar"
  },
  "BarChart3": {
    "redrawnNodes": reviewedDrawings.BarChart3,
    "icon": "chart-no-axes-column",
    "version": "1.22.0",
    "sha256": "ef7367fe078c084cc8ab8da2b4717263545dfc5282f5f95fb2dfe9bca2f718d7",
    "nodes": [
      [
        "path",
        {
          "d": "M5 21v-6"
        }
      ],
      [
        "path",
        {
          "d": "M12 21V3"
        }
      ],
      [
        "path",
        {
          "d": "M19 21V9"
        }
      ]
    ],
    "match": "similar"
  },
  "Bot": {
    "redrawnNodes": reviewedDrawings.Bot,
    "icon": "bot",
    "version": "1.22.0",
    "sha256": "c8f3d1749fcbfa90613144ea0fdcbda922fd087b697ba372f137a1ddb02d8854",
    "nodes": [
      [
        "path",
        {
          "d": "M12 8V4H8"
        }
      ],
      [
        "rect",
        {
          "width": "16",
          "height": "12",
          "x": "4",
          "y": "8",
          "rx": "2"
        }
      ],
      [
        "path",
        {
          "d": "M2 14h2"
        }
      ],
      [
        "path",
        {
          "d": "M20 14h2"
        }
      ],
      [
        "path",
        {
          "d": "M15 13v2"
        }
      ],
      [
        "path",
        {
          "d": "M9 13v2"
        }
      ]
    ],
    "match": "similar"
  },
  "Clapperboard": {
    "redrawnNodes": reviewedDrawings.Clapperboard,
    "icon": "clapperboard",
    "version": "1.22.0",
    "sha256": "4f0f80dcb15638dd93e28a0c9516464ac01182a49e7fad6d24545351a28edaca",
    "nodes": [
      [
        "path",
        {
          "d": "m12.296 3.464 3.02 3.956"
        }
      ],
      [
        "path",
        {
          "d": "M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z"
        }
      ],
      [
        "path",
        {
          "d": "M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
        }
      ],
      [
        "path",
        {
          "d": "m6.18 5.276 3.1 3.899"
        }
      ]
    ],
    "match": "similar"
  },
  "ClipboardCheck": {
    "redrawnNodes": roundedDrawings.ClipboardCheck,
    "icon": "clipboard-check",
    "version": "1.22.0",
    "sha256": "583d610852fab2e7edccbb025878a09504ce0da55ea9fdef0d778f075dd6b82b",
    "nodes": [
      [
        "rect",
        {
          "width": "8",
          "height": "4",
          "x": "8",
          "y": "2",
          "rx": "1",
          "ry": "1"
        }
      ],
      [
        "path",
        {
          "d": "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"
        }
      ],
      [
        "path",
        {
          "d": "m9 14 2 2 4-4"
        }
      ]
    ],
    "match": "similar"
  },
  "ListChecks": {
    "redrawnNodes": roundedDrawings.ListChecks,
    "icon": "list-checks",
    "version": "1.22.0",
    "sha256": "98358e067fa1bf9e62a44f3300b87830d79238de0cb95ead41832716a2eac1e6",
    "nodes": [
      [
        "path",
        {
          "d": "M13 5h8"
        }
      ],
      [
        "path",
        {
          "d": "M13 12h8"
        }
      ],
      [
        "path",
        {
          "d": "M13 19h8"
        }
      ],
      [
        "path",
        {
          "d": "m3 17 2 2 4-4"
        }
      ],
      [
        "path",
        {
          "d": "m3 7 2 2 4-4"
        }
      ]
    ],
    "match": "similar"
  },
  "Eye": {
    "redrawnNodes": roundedDrawings.Eye,
    "icon": "eye",
    "version": "1.22.0",
    "sha256": "b61cf77054957af46adfacb21f0312b647f57e0a90a5b20e16360f89e09360e8",
    "nodes": [
      [
        "path",
        {
          "d": "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"
        }
      ],
      [
        "circle",
        {
          "cx": "12",
          "cy": "12",
          "r": "3"
        }
      ]
    ],
    "match": "similar"
  },
  "Hammer": {
    "redrawnNodes": reviewedDrawings.Hammer,
    "icon": "hammer",
    "version": "1.22.0",
    "sha256": "f74639e6ffaf6121b6cc5f6d004ec6c773e3977dc2913c98db2517069729715f",
    "nodes": [
      [
        "path",
        {
          "d": "m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9"
        }
      ],
      [
        "path",
        {
          "d": "m18 15 4-4"
        }
      ],
      [
        "path",
        {
          "d": "m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"
        }
      ]
    ],
    "match": "similar"
  },
  "Layers": {
    "icon": "copy",
    "version": "1.22.0",
    "sha256": "a4b43a0bb917773e0ecbcdeb4a464ad3c77428f872ef74752a3663c87166c372",
    "nodes": [
      [
        "rect",
        {
          "width": "14",
          "height": "14",
          "x": "8",
          "y": "8",
          "rx": "2",
          "ry": "2"
        }
      ],
      [
        "path",
        {
          "d": "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"
        }
      ]
    ],
    "match": "similar",
    "transform": "translate(24 0) scale(-1 1)"
  },
  "PanelTopOpen": {
    "icon": "panel-top-open",
    "version": "1.22.0",
    "sha256": "4e334dda25174757509f17ef15dbfcdc0e42c7082d8af855be03179715b728dd",
    "nodes": [
      [
        "rect",
        {
          "width": "18",
          "height": "18",
          "x": "3",
          "y": "3",
          "rx": "2"
        }
      ],
      [
        "path",
        {
          "d": "M3 9h18"
        }
      ],
      [
        "path",
        {
          "d": "m15 14-3 3-3-3"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-1.333 -1.333) scale(1.1111)",
    "strokeWidth": 1.8
  },
  "PenTool": {
    "icon": "pen-tool",
    "version": "1.22.0",
    "sha256": "6c337180458795ca25ccaf2250f8fb1f79a8e04ffb5932069cf786d6d0b9abe7",
    "nodes": [
      [
        "path",
        {
          "d": "M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z"
        }
      ],
      [
        "path",
        {
          "d": "m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a1 1 0 0 0-1.207 1.207L5.35 15.879a1 1 0 0 0 .776.746L13 18"
        }
      ],
      [
        "path",
        {
          "d": "m2.3 2.3 7.286 7.286"
        }
      ],
      [
        "circle",
        {
          "cx": "11",
          "cy": "11",
          "r": "2"
        }
      ]
    ],
    "match": "similar",
    "rectRadius": 3,
    "transform": "translate(-0.041 -0.041) scale(1.0204)",
    "strokeWidth": 1.96
  },
  "SlidersHorizontal": {
    "redrawnNodes": roundedDrawings.SlidersHorizontal,
    "icon": "sliders-horizontal",
    "version": "1.22.0",
    "sha256": "dabdd831ee9f13639cae8d91f4f242b0f94074f6d0c9584e9d71c543810c1950",
    "nodes": [
      [
        "path",
        {
          "d": "M10 5H3"
        }
      ],
      [
        "path",
        {
          "d": "M12 19H3"
        }
      ],
      [
        "path",
        {
          "d": "M14 3v4"
        }
      ],
      [
        "path",
        {
          "d": "M16 17v4"
        }
      ],
      [
        "path",
        {
          "d": "M21 12h-9"
        }
      ],
      [
        "path",
        {
          "d": "M21 19h-5"
        }
      ],
      [
        "path",
        {
          "d": "M21 5h-7"
        }
      ],
      [
        "path",
        {
          "d": "M8 10v4"
        }
      ],
      [
        "path",
        {
          "d": "M8 12H3"
        }
      ]
    ],
    "match": "similar"
  },
  "Sparkles": {
    "redrawnNodes": roundedDrawings.Sparkles,
    "icon": "sparkle",
    "version": "1.22.0",
    "sha256": "e0c3c2aa6630476919f68a0d5e96bcaec25af5a186ce4e313840bd035c236927",
    "nodes": [
      [
        "path",
        {
          "d": "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"
        }
      ]
    ],
    "match": "similar"
  },
  "Wand2": {
    "redrawnNodes": roundedDrawings.Wand2,
    "icon": "wand-sparkles",
    "version": "1.22.0",
    "sha256": "59b5d55623a4e763565b109af1f9f5cec1091c57824c13891247c305e12da73a",
    "nodes": [
      [
        "path",
        {
          "d": "m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"
        }
      ],
      [
        "path",
        {
          "d": "m14 7 3 3"
        }
      ],
      [
        "path",
        {
          "d": "M5 6v4"
        }
      ],
      [
        "path",
        {
          "d": "M19 14v4"
        }
      ],
      [
        "path",
        {
          "d": "M10 2v2"
        }
      ],
      [
        "path",
        {
          "d": "M7 8H3"
        }
      ],
      [
        "path",
        {
          "d": "M21 16h-4"
        }
      ],
      [
        "path",
        {
          "d": "M11 3H9"
        }
      ]
    ],
    "match": "similar"
  },
  "PaperPlane": {
    "redrawnNodes": reviewedDrawings.PaperPlane,
    "icon": "send",
    "version": "1.22.0",
    "sha256": "10cec5ae3bdfeb7ceda0435f6cc875bb8f150c0e624c7a51e0b0a74ccec1d046",
    "nodes": [
      [
        "path",
        {
          "d": "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"
        }
      ],
      [
        "path",
        {
          "d": "m21.854 2.147-10.94 10.939"
        }
      ]
    ],
    "match": "similar"
  },
  "PaperPlaneFilled": {
    "redrawnNodes": [["g", { fill: paperPlaneFilledDrawing.rootFill, stroke: "none" }, paperPlaneFilledDrawing.nodes]],
    "icon": "send",
    "version": "1.22.0",
    "sha256": "10cec5ae3bdfeb7ceda0435f6cc875bb8f150c0e624c7a51e0b0a74ccec1d046",
    "nodes": [
      [
        "path",
        {
          "d": "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"
        }
      ],
      [
        "path",
        {
          "d": "m21.854 2.147-10.94 10.939"
        }
      ]
    ],
    "match": "similar"
  },
  "OverviewGrid": {
    "redrawnNodes": roundedDrawings.OverviewGrid,
    "icon": "layout-grid",
    "version": "1.22.0",
    "sha256": "1651811cc51d7fee864835b75039908601f3b8dd741d513146f8e71edf575f87",
    "nodes": [
      [
        "rect",
        {
          "width": "7",
          "height": "7",
          "x": "3",
          "y": "3",
          "rx": "1"
        }
      ],
      [
        "rect",
        {
          "width": "7",
          "height": "7",
          "x": "14",
          "y": "3",
          "rx": "1"
        }
      ],
      [
        "rect",
        {
          "width": "7",
          "height": "7",
          "x": "14",
          "y": "14",
          "rx": "1"
        }
      ],
      [
        "rect",
        {
          "width": "7",
          "height": "7",
          "x": "3",
          "y": "14",
          "rx": "1"
        }
      ]
    ],
    "match": "similar"
  },
  "InvitePerson": {
    "icon": "user-round-plus",
    "version": "1.22.0",
    "sha256": "2407c51ad60dd89f1dbce9994e6128619b6d5ebddcd008f429ea0a1661861472",
    "nodes": [
      [
        "path",
        {
          "d": "M2 21a8 8 0 0 1 13.292-6"
        }
      ],
      [
        "circle",
        {
          "cx": "10",
          "cy": "8",
          "r": "5"
        }
      ],
      [
        "path",
        {
          "d": "M19 16v6"
        }
      ],
      [
        "path",
        {
          "d": "M22 19h-6"
        }
      ]
    ],
    "match": "similar"
  },
  "Microphone": {
    "icon": "mic",
    "version": "1.22.0",
    "sha256": "9df6e3017c3fa11790474ee115daffb9b09df638c46163b3ba7105b957bd4340",
    "nodes": [
      [
        "path",
        {
          "d": "M12 19v3"
        }
      ],
      [
        "path",
        {
          "d": "M19 10v2a7 7 0 0 1-14 0v-2"
        }
      ],
      [
        "rect",
        {
          "x": "9",
          "y": "2",
          "width": "6",
          "height": "13",
          "rx": "3"
        }
      ]
    ],
    "match": "similar"
  },
  "Sliders": {
    "icon": "settings-2",
    "version": "1.22.0",
    "sha256": "b2def2a62cd78bde74d012e74337f5b558e584d077b3eb5075f76bda14e1f1ab",
    "nodes": [
      [
        "path",
        {
          "d": "M14 17H5"
        }
      ],
      [
        "path",
        {
          "d": "M19 7h-9"
        }
      ],
      [
        "circle",
        {
          "cx": "17",
          "cy": "17",
          "r": "3"
        }
      ],
      [
        "circle",
        {
          "cx": "7",
          "cy": "7",
          "r": "3"
        }
      ]
    ],
    "match": "similar"
  }
} as const satisfies Record<string, LicensedProposal>
