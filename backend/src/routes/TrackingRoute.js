import { Router } from "express";
import { trackMetaEvent } from "../controllers/TrackingController.js";

const trackingRouter = Router();

// Public endpoint mirroring browser pixel events into the Meta Conversions API
trackingRouter.post("/meta/event", trackMetaEvent);

export default trackingRouter;
