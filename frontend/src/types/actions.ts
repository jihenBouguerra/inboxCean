export type BulkActionType = 'delete' | 'archive' | 'read' | 'unsubscribe';

export interface ActionResult {
  deleted?: number;
  archived?: number;
  updated?: number;
  success?: boolean;
  message?: string;
  url?: string;
}
