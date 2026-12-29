import { auth } from './firebase';

const PROPOSAL_FILENAME = 'Thuyet_Minh_Du_An_PHY_ENGLISH_SV_STARTUP_IX.docx';

export async function getAuthBearerHeaders(
  label = 'tài liệu nội bộ của nhóm dự án'
): Promise<Record<string, string>> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error(
      `Vui lòng đăng nhập tài khoản Quản trị viên hoặc Trợ giảng để truy cập ${label}.`
    );
  }
  const idToken = await currentUser.getIdToken();
  return {
    Authorization: `Bearer ${idToken}`,
  };
}

export async function downloadProtectedExport(
  endpoint: string,
  filename: string,
  label = 'tài liệu nội bộ của nhóm dự án'
): Promise<void> {
  const headers = await getAuthBearerHeaders(label);
  const res = await fetch(endpoint, {
    method: 'GET',
    headers,
    cache: 'no-store',
  });

  if (!res.ok) {
    let message = `Bạn không có quyền tải ${label}.`;
    try {
      const data = (await res.json()) as { error?: string };
      if (typeof data?.error === 'string' && data.error.trim()) {
        message = data.error;
      }
    } catch {
      // Keep default Vietnamese error message if response body is not JSON
    }
    throw new Error(message);
  }

  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
  }
}

export async function downloadProposalDocx(): Promise<void> {
  return downloadProtectedExport(
    '/api/export/proposal-docx',
    PROPOSAL_FILENAME,
    'Bản thuyết minh dự án'
  );
}
