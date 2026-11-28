const BASE = import.meta.env.BASE_URL;
const asset = (p) => `${BASE}${p.replace(/^\/+/, '')}`;

export const NOOR_TOUR = {
  brand: {
    name: 'NOOR',
    location: 'MALDIVES'
  },
  startNodeId: 'lagoon-villa',
  orderedNodeIds: ['lagoon-villa', 'master-suite', 'living-room'],
  nodes: {
    'lagoon-villa': {
      id: 'lagoon-villa',
      mode: 'aerial',
      step: '00',
      eyebrow: 'OVERWATER VILLA · LAGOON SIDE',
      title: 'Lagoon Villa',
      image: asset('assets/scenes/aerial-villas.jpg'),
      thumb: asset('assets/scenes/aerial-villas.jpg'),
      camera: { baseZoom: 1.07, panX: 0.032, panY: 0.018 },
      specs: [
        { value: '185', unit: 'SQM' },
        { value: '3', unit: 'BEDS' },
        { value: '360°', unit: 'VIEW' }
      ],
      primaryAction: {
        label: 'EXPLORE VILLA',
        targetNodeId: 'master-suite'
      },
      backAction: null,
      hotspots: [
        {
          id: 'hs-lagoon-villa',
          label: 'Lagoon Villa',
          x: 0.50,
          y: 0.52,
          targetNodeId: 'master-suite'
        }
      ]
    },
    'master-suite': {
      id: 'master-suite',
      mode: 'pano360',
      step: '01',
      eyebrow: '01 · FROM THE VILLA',
      title: 'Master Suite',
      panorama: asset('assets/panos/master-suite-360.jpg'),
      thumb: asset('assets/scenes/master-suite.jpg'),
      initialView: { yaw: 180, pitch: -2, fov: 72 },
      specs: [
        { value: '64', unit: 'SQM' },
        { value: 'King', unit: 'BED' },
        { value: 'Ocean', unit: 'VIEW' }
      ],
      primaryAction: {
        label: 'LIVING ROOM',
        targetNodeId: 'living-room'
      },
      backAction: {
        label: 'BACK TO THE VILLAS',
        targetNodeId: 'lagoon-villa'
      },
      hotspots: [
        {
          id: 'hs-suite-door-living',
          label: 'Living Room',
          yaw: -95,
          pitch: -4,
          targetNodeId: 'living-room'
        },
        {
          id: 'hs-suite-pool-back',
          label: 'Lagoon Villas',
          yaw: 0,
          pitch: -5,
          targetNodeId: 'lagoon-villa'
        }
      ]
    },
    'living-room': {
      id: 'living-room',
      mode: 'pano360',
      step: '02',
      eyebrow: '02 · INSIDE THE VILLA',
      title: 'Living Room',
      panorama: asset('assets/panos/living-room-360.jpg'),
      thumb: asset('assets/scenes/living-room.jpg'),
      initialView: { yaw: 0, pitch: -2, fov: 74 },
      specs: [
        { value: 'Island', unit: 'VIEW' },
        { value: '4', unit: 'SEATS' },
        { value: 'Direct', unit: 'ACCESS' }
      ],
      primaryAction: null,
      backAction: {
        label: 'BACK TO THE SUITE',
        targetNodeId: 'master-suite'
      },
      hotspots: [
        {
          id: 'hs-living-door-suite',
          label: 'Master Suite',
          yaw: 88,
          pitch: -4,
          targetNodeId: 'master-suite'
        }
      ]
    }
  },
  edges: [
    {
      id: 'aerial-to-suite',
      from: 'lagoon-villa',
      to: 'master-suite',
      videoForward: asset('assets/videos/aerial-to-suite-fwd.mp4'),
      videoReverse: asset('assets/videos/aerial-to-suite-rev.mp4'),
      reverseAlignView: { yaw: 180, pitch: -2, fov: 72 },
      arriveForwardView: { yaw: 180, pitch: -2, fov: 72 }
    },
    {
      id: 'suite-to-living',
      from: 'master-suite',
      to: 'living-room',
      videoForward: asset('assets/videos/suite-to-living-fwd.mp4'),
      videoReverse: asset('assets/videos/suite-to-living-rev.mp4'),
      forwardAlignView: { yaw: 180, pitch: -2, fov: 72 },
      arriveForwardView: { yaw: 0, pitch: -2, fov: 74 },
      reverseAlignView: { yaw: 0, pitch: -2, fov: 74 },
      arriveReverseView: { yaw: 180, pitch: -2, fov: 72 }
    }
  ]
};

export function findEdgePath(tour, startId, targetId) {
  if (startId === targetId) return [];
  const queue = [[startId, []]];
  const visited = new Set([startId]);

  while (queue.length > 0) {
    const [cur, path] = queue.shift();
    for (const edge of tour.edges) {
      if (edge.from === cur && !visited.has(edge.to)) {
        const next = [...path, { edge, direction: 'forward', from: edge.from, to: edge.to }];
        if (edge.to === targetId) return next;
        visited.add(edge.to);
        queue.push([edge.to, next]);
      } else if (edge.to === cur && !visited.has(edge.from)) {
        const next = [...path, { edge, direction: 'reverse', from: edge.to, to: edge.from }];
        if (edge.from === targetId) return next;
        visited.add(edge.from);
        queue.push([edge.from, next]);
      }
    }
  }
  return [];
}
