import { InquiryModel } from "../models/inquiry.model.js";
import { StoreSettingsModel } from "../models/storeSettings.model.js";
import {
  resolveInquiryEventName,
  sendMetaCapiLeadEvent,
  sendMetaCapiPurchaseEvent,
} from "../services/metaCapi.service.js";
import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let defaultTransport = null;

// Retrieves or initializes SMTP transporter
const getTransport = () => {
  if (!defaultTransport) {
    const isSecure =
      Number(env.SMTP_PORT) === 465 ||
      String(env.SMTP_ENCRYPTION).toLowerCase() === "ssl";

    defaultTransport = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: Number(env.SMTP_PORT),
      secure: isSecure,
      tls: {
        rejectUnauthorized: false,
      },
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return defaultTransport;
};

// Sends SMTP notification email on new assessment or contact submission
const sendInquiryNotification = async (inquiry) => {
  if (!env.SMTP_USER || !env.SMTP_PASSWORD) {
    return;
  }

  const transport = getTransport();
  const settingsDoc = await StoreSettingsModel.findOne({ key: "default" }).lean().catch(() => null);
  const extraRecipients = Array.isArray(settingsDoc?.business?.forwardEmails)
    ? settingsDoc.business.forwardEmails.filter(Boolean)
    : [];
  const recipient = Array.from(new Set(["contact@caresbangladesh.com", ...extraRecipients])).join(", ");
  const fromName = env.SMTP_FROM_NAME || "Cares Bangladesh";
  const fromEmail = env.SMTP_FROM || env.SMTP_USER;

  const subject = `[New Assessment/Inquiry] ${inquiry.parentName} - ${inquiry.service || "General"}`;
  const text = `New Assessment Booking / Inquiry Received:

Parent Name: ${inquiry.parentName}
Child Name: ${inquiry.childName || "N/A"}
Child Age: ${inquiry.childAge || "N/A"}
Phone: ${inquiry.phone}
Email: ${inquiry.email || "N/A"}
Program/Service: ${inquiry.service}
Preferred Date: ${inquiry.preferredDate || "N/A"}
Notes: ${inquiry.notes || "None"}
Source: ${inquiry.source}
Date: ${new Date().toLocaleString()}
`;

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #0284c7; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 20px;">New Assessment Booking / Inquiry</h2>
      </div>
      <div style="padding: 24px;">
        <p style="font-size: 14px; margin-top: 0;">A new patient consultation/assessment request has been submitted through the website.</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 0; font-weight: bold; width: 35%;">Parent's Name:</td>
            <td style="padding: 8px 0;">${inquiry.parentName}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 0; font-weight: bold;">Phone:</td>
            <td style="padding: 8px 0;"><a href="tel:${inquiry.phone}" style="color: #0284c7; font-weight: bold;">${inquiry.phone}</a></td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 0; font-weight: bold;">Child's Name:</td>
            <td style="padding: 8px 0;">${inquiry.childName || "N/A"}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 0; font-weight: bold;">Child's Age:</td>
            <td style="padding: 8px 0;">${inquiry.childAge || "N/A"}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 0; font-weight: bold;">Program / Service:</td>
            <td style="padding: 8px 0;">${inquiry.service || "N/A"}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 0; font-weight: bold;">Preferred Date:</td>
            <td style="padding: 8px 0;">${inquiry.preferredDate || "N/A"}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 0; font-weight: bold;">Email:</td>
            <td style="padding: 8px 0;">${inquiry.email || "N/A"}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; vertical-align: top;">Notes / Concerns:</td>
            <td style="padding: 8px 0;">${inquiry.notes || "None"}</td>
          </tr>
        </table>
      </div>
      <div style="background-color: #f8fafc; padding: 12px 24px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
        Received from Cares Bangladesh Website Submission Portal.
      </div>
    </div>
  `;

  try {
    await transport.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: recipient,
      replyTo: inquiry.email || undefined,
      subject,
      text,
      html,
    });
  } catch (err) {
    console.error("Failed to send inquiry SMTP notification:", err.message);
  }
};

// Handles public assessment and contact inquiry submissions
export const createInquiry = async (req, res, next) => {
  try {
    const {
      parentName,
      childName = "",
      childAge = "",
      phone,
      email = "",
      service = "Speech & Language Therapy",
      preferredDate = "",
      notes = "",
      source = "website",
      fbp = "",
      fbc = "",
      metaEventId = "",
    } = req.body || {};

    if (!parentName || !phone) {
      return res.status(400).json({
        status: "error",
        message: "Parent name and phone number are required.",
      });
    }

    const inquiry = await InquiryModel.create({
      parentName: String(parentName).trim(),
      childName: String(childName).trim(),
      childAge: String(childAge).trim(),
      phone: String(phone).trim(),
      email: String(email).trim(),
      service: String(service).trim(),
      preferredDate: String(preferredDate).trim(),
      notes: String(notes).trim(),
      source: String(source).trim(),
      fbp: String(fbp).trim().slice(0, 120),
      fbc: String(fbc).trim().slice(0, 300),
      metaEventId: String(metaEventId).trim().slice(0, 120),
    });

    sendInquiryNotification(inquiry).catch(() => {});

    // Mirrors the browser pixel conversion server-side, sharing event_id for Meta deduplication
    sendMetaCapiLeadEvent(inquiry, req)
      .then(async (result) => {
        if (!result?.ok) return;
        await InquiryModel.updateOne(
          { _id: inquiry._id },
          { $addToSet: { capiEvents: resolveInquiryEventName(inquiry) } }
        ).catch(() => {});
      })
      .catch(() => {});

    res.status(201).json({
      status: "success",
      message: "Your inquiry has been received. Our clinical team will reach out soon.",
      data: inquiry,
    });
  } catch (error) {
    next(error);
  }
};

// Builds a Dhaka-timezone day boundary Date from a YYYY-MM-DD string
const parseDhakaDateBound = (value, isEnd = false) => {
  const clean = String(value || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const suffix = isEnd ? "T23:59:59.999+06:00" : "T00:00:00.000+06:00";
  const parsed = new Date(`${clean}${suffix}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

// Escapes regex metacharacters for safe search queries
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Retrieves paginated and filtered inquiries with status summary for admin dashboard
export const getInquiries = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(5000, parseInt(req.query.limit, 10) || 20));
    const statusParam = String(req.query.status || "").trim();
    const sourceParam = String(req.query.source || "").trim();
    const searchParam = String(req.query.search || "").trim();
    const dateFromParam = String(req.query.dateFrom || "").trim();
    const dateToParam = String(req.query.dateTo || "").trim();
    const sortByParam = String(req.query.sortBy || "createdAt").trim();
    const sortOrderParam = String(req.query.sortOrder || "desc").trim().toLowerCase();

    const baseQuery = {};

    const fromDate = parseDhakaDateBound(dateFromParam, false);
    const toDate = parseDhakaDateBound(dateToParam, true);
    if (fromDate || toDate) {
      baseQuery.createdAt = {};
      if (fromDate) baseQuery.createdAt.$gte = fromDate;
      if (toDate) baseQuery.createdAt.$lte = toDate;
    }

    if (sourceParam && sourceParam !== "all") {
      baseQuery.source = new RegExp(`^${escapeRegex(sourceParam)}`, "i");
    }

    if (searchParam) {
      const rx = new RegExp(escapeRegex(searchParam), "i");
      baseQuery.$or = [
        { parentName: rx },
        { childName: rx },
        { phone: rx },
        { email: rx },
        { service: rx },
        { notes: rx },
        { source: rx },
      ];
    }

    const query = { ...baseQuery };
    if (statusParam && statusParam !== "all") {
      const statuses = statusParam
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (statuses.length === 1) {
        query.status = statuses[0];
      } else if (statuses.length > 1) {
        query.status = { $in: statuses };
      }
    }

    const allowedSortFields = ["createdAt", "parentName", "status", "service", "source"];
    const sortField = allowedSortFields.includes(sortByParam) ? sortByParam : "createdAt";
    const sortDir = sortOrderParam === "asc" ? 1 : -1;

    const [total, rawInquiries, summaryAgg] = await Promise.all([
      InquiryModel.countDocuments(query),
      InquiryModel.find(query)
        .sort({ [sortField]: sortDir })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      InquiryModel.aggregate([
        { $match: baseQuery },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    const summary = {
      total: 0,
      pending: 0,
      contacted: 0,
      scheduled: 0,
      completed: 0,
      paid: 0,
      cancelled: 0,
    };

    summaryAgg.forEach((item) => {
      const key = String(item._id || "pending");
      const count = Number(item.count) || 0;
      summary.total += count;
      if (Object.prototype.hasOwnProperty.call(summary, key)) {
        summary[key] = count;
      }
    });

    const inquiries = rawInquiries.map((doc) => ({
      ...doc,
      id: doc._id?.toString(),
    }));

    res.json({
      status: "success",
      data: inquiries,
      summary,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Determines whether an update marks the lead as a paid (converted) customer
const resolvesToPaid = (payload = {}) => {
  if (payload.isPaid === true) return true;
  return String(payload.status || "").toLowerCase() === "paid";
};

// Updates status, payment state or notes for an inquiry record
export const updateInquiry = async (req, res, next) => {
  try {
    const existing = await InquiryModel.findById(req.params.id).lean();
    if (!existing) return res.status(404).json({ status: "error", message: "Inquiry not found" });

    const payload = { ...(req.body || {}) };
    const becomesPaid = resolvesToPaid(payload);
    const wasPaid = Boolean(existing.isPaid) || String(existing.status || "").toLowerCase() === "paid";

    if (becomesPaid) {
      payload.isPaid = true;
      payload.status = "paid";
      payload.paidAt = existing.paidAt || new Date();
      if (payload.paidAmount !== undefined) {
        const amount = Number(payload.paidAmount);
        payload.paidAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
      }
    } else if (payload.isPaid === false) {
      payload.paidAt = null;
    }

    const inquiry = await InquiryModel.findByIdAndUpdate(req.params.id, payload, { new: true });
    if (!inquiry) return res.status(404).json({ status: "error", message: "Inquiry not found" });

    // Fires a one-time server-side Purchase event when a lead first converts to paid
    const alreadySent = (existing.capiEvents || []).includes("Purchase");
    if (becomesPaid && !wasPaid && !alreadySent) {
      sendMetaCapiPurchaseEvent(inquiry, req)
        .then(async (result) => {
          if (!result?.ok) return;
          await InquiryModel.updateOne(
            { _id: inquiry._id },
            { $addToSet: { capiEvents: "Purchase" } }
          ).catch(() => {});
        })
        .catch(() => {});
    }

    res.json({ status: "success", data: inquiry });
  } catch (error) {
    next(error);
  }
};

// Deletes an inquiry record
export const deleteInquiry = async (req, res, next) => {
  try {
    const inquiry = await InquiryModel.findByIdAndDelete(req.params.id);
    if (!inquiry) return res.status(404).json({ status: "error", message: "Inquiry not found" });
    res.json({ status: "success", message: "Inquiry deleted" });
  } catch (error) {
    next(error);
  }
};
