import { Router } from 'express';
import health from './health.routes.js';
import auth from './auth.routes.js';
import user from './user.routes.js';
import course from './course.routes.js';
import team from './team.routes.js';
import milestone from './milestone.routes.js';
import github from './github.routes.js';
import submission from './submission.routes.js';
import grade from './grade.routes.js';

const router = Router();

router.use(health);
router.use(auth);
router.use(user);
router.use(course);
router.use(team);
router.use(milestone);
router.use(github);
router.use(submission);
router.use(grade);
// Mount further routers here as they are created (auth, user, course, team, ...).

export default router;