import { Router } from "express";
import {
  create,
  list,
  read,
  remove,
  stats,
  update,
} from "../controllers/incidentController.js";
import { validate } from "../middleware/validate.js";
import {
  createIncidentSchema,
  incidentIdSchema,
  incidentListQuerySchema,
  updateIncidentSchema,
} from "../validators/incidentValidators.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.get("/stats", asyncHandler(stats));
router.get("/", validate(incidentListQuerySchema, "query"), asyncHandler(list));
router.post("/", validate(createIncidentSchema), asyncHandler(create));
router.get("/:id", validate(incidentIdSchema, "params"), asyncHandler(read));
router.put(
  "/:id",
  validate(incidentIdSchema, "params"),
  validate(updateIncidentSchema),
  asyncHandler(update),
);
router.delete("/:id", validate(incidentIdSchema, "params"), asyncHandler(remove));

export default router;
