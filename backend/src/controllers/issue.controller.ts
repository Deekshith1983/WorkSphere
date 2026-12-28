import type { Request, Response } from "express";

import { issueService } from "../services/issue.service";
import { sendSuccess } from "../utils/apiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import type {
  AssignIssueInput,
  ConvertIssueToTaskInput,
  CreateIssueInput,
  ListIssuesQuery,
  MyIssuesQuery,
} from "../validators/issue.validator";

export const issueController = {
  report: asyncHandler(async (req: Request, res: Response) => {
    const issue = issueService.reportIssue(
      req.user!.id,
      req.body as CreateIssueInput
    );
    sendSuccess(res, issue, "Issue reported successfully.", 201);
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const result = issueService.listIssues(
      req.query as unknown as ListIssuesQuery
    );
    sendSuccess(res, result, "Issues retrieved successfully.");
  }),

  myIssues: asyncHandler(async (req: Request, res: Response) => {
    const result = issueService.listMyReportedIssues(
      req.user!.id,
      req.query as unknown as MyIssuesQuery
    );
    sendSuccess(res, result, "Reported issues retrieved successfully.");
  }),

  assigned: asyncHandler(async (req: Request, res: Response) => {
    const result = issueService.listAssignedIssues(
      req.user!.id,
      req.query as unknown as MyIssuesQuery
    );
    sendSuccess(res, result, "Assigned issues retrieved successfully.");
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const issue = issueService.getIssueDetails(
      Number(req.params.id),
      req.user!
    );
    sendSuccess(res, issue, "Issue details retrieved successfully.");
  }),

  assign: asyncHandler(async (req: Request, res: Response) => {
    const issue = issueService.assignIssue(
      Number(req.params.id),
      req.user!.id,
      req.body as AssignIssueInput
    );
    sendSuccess(res, issue, "Issue assigned successfully.");
  }),

  start: asyncHandler(async (req: Request, res: Response) => {
    const issue = issueService.startIssue(Number(req.params.id), req.user!.id);
    sendSuccess(res, issue, "Issue marked as in progress.");
  }),

  complete: asyncHandler(async (req: Request, res: Response) => {
    const issue = issueService.completeIssue(
      Number(req.params.id),
      req.user!.id
    );
    sendSuccess(res, issue, "Issue marked as completed.");
  }),

  uploadAttachments: asyncHandler(async (req: Request, res: Response) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const attachments = issueService.addAttachments(
      Number(req.params.id),
      req.user!,
      files
    );
    sendSuccess(res, attachments, "Issue attachments uploaded successfully.", 201);
  }),

  convertToTask: asyncHandler(async (req: Request, res: Response) => {
    const result = issueService.convertToTask(
      Number(req.params.id),
      req.user!.id,
      req.body as ConvertIssueToTaskInput
    );
    sendSuccess(res, result, "Issue converted to task successfully.", 201);
  }),
};
