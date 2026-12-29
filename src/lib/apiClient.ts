/**
 * Safe API JSON response parser.
 * Prevents raw JSON.parse crashes ("Unexpected token '<', <html>...") when a
 * reverse proxy or gateway returns an HTML error page (e.g., 502/504 timeout).
 */
export async function parseApiJson<T>(
  response: Response,
  fallbackErrorVi: string
): Promise<T> {
  const rawText = await response.text();
  const trimmed = rawText.trim();

  let parsed: (T & { error?: string }) | null = null;
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      parsed = JSON.parse(trimmed) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (parsed && typeof parsed === 'object' && 'error' in parsed && parsed.error) {
      throw new Error(parsed.error);
    }
    if (response.status === 504 || response.status === 408) {
      throw new Error(
        'Máy chủ phản hồi quá lâu do lưu lượng truy cập cao. Thầy/cô vui lòng bấm thử lại ngay nhé.'
      );
    }
    if (response.status === 502 || response.status === 503) {
      throw new Error(
        'Hệ thống AI đang tạm bận hoặc đang kết nối lại. Thầy/cô vui lòng đợi 3–5 giây rồi thử lại.'
      );
    }
    if (response.status === 413) {
      throw new Error(
        'Dữ liệu gửi lên quá lớn. Thầy/cô vui lòng thu âm ngắn hơn hoặc chọn tệp nhỏ hơn.'
      );
    }
    throw new Error(fallbackErrorVi);
  }

  if (parsed === null) {
    throw new Error(
      'Máy chủ vừa trả về phản hồi không đúng định dạng do gián đoạn mạng. Thầy/cô vui lòng thử lại.'
    );
  }

  if (typeof parsed === 'object' && 'error' in parsed && parsed.error) {
    throw new Error(parsed.error);
  }

  return parsed;
}
