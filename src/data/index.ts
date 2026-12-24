import cp1 from './checkpoint-01-modules-1-4.json';
import cp2 from './checkpoint-02-modules-5-6.json';
import cp3 from './checkpoint-03-modules-7-9.json';
import cp4 from './checkpoint-04-modules-10-13.json';
import cp5 from './checkpoint-05-modules-14-16.json';

import finalPractice from './final-01-practice-final.json';
import finalCourse from './final-02-course-final.json';

import mod01 from './module-01-basic-device-configuration.json';
import mod02 from './module-02-switching-concepts.json';
import mod03 from './module-03-vlans.json';
import mod04 from './module-04-inter-vlan-routing.json';
import mod05 from './module-05-stp-concepts.json';
import mod06 from './module-06-etherchannel.json';
import mod07 from './module-07-dhcpv4.json';
import mod08 from './module-08-slaac-and-dhcpv6.json';
import mod09 from './module-09-fhrp-concepts.json';
import mod10 from './module-10-lan-security-concepts.json';
import mod11 from './module-11-switch-security-configuration.json';
import mod12 from './module-12-wlan-concepts.json';
import mod13 from './module-13-wlan-configuration.json';
import mod14 from './module-14-routing-concepts.json';
import mod15 from './module-15-ip-static-routing.json';
import mod16 from './module-16-troubleshoot-static-routes.json';
import mod17 from './module-17-supplemental-module.json';

import type { CheckpointDataset, QuizQuestion } from '../types/quiz';

export const CHECKPOINT_DATASETS: CheckpointDataset[] = [
  cp1 as CheckpointDataset,
  cp2 as CheckpointDataset,
  cp3 as CheckpointDataset,
  cp4 as CheckpointDataset,
  cp5 as CheckpointDataset,
  finalPractice as CheckpointDataset,
  finalCourse as CheckpointDataset,
  mod01 as CheckpointDataset,
  mod02 as CheckpointDataset,
  mod03 as CheckpointDataset,
  mod04 as CheckpointDataset,
  mod05 as CheckpointDataset,
  mod06 as CheckpointDataset,
  mod07 as CheckpointDataset,
  mod08 as CheckpointDataset,
  mod09 as CheckpointDataset,
  mod10 as CheckpointDataset,
  mod11 as CheckpointDataset,
  mod12 as CheckpointDataset,
  mod13 as CheckpointDataset,
  mod14 as CheckpointDataset,
  mod15 as CheckpointDataset,
  mod16 as CheckpointDataset,
  mod17 as CheckpointDataset,
];

export const CHECKPOINTS_BY_ID = new Map<string, CheckpointDataset>(
  CHECKPOINT_DATASETS.map((cp) => [cp.id, cp])
);

export const ALL_QUESTIONS: QuizQuestion[] = CHECKPOINT_DATASETS.flatMap(
  (cp) => cp.questions
);

export const QUESTIONS_BY_ID = new Map<string, QuizQuestion>(
  ALL_QUESTIONS.map((q) => [q.id, q])
);
