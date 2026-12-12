let worker: Worker | undefined;
export function science(path: string, data: unknown) {
  return new Promise<Response>((resolve, reject) => {
    const thread = (worker ??= new Worker(
      process.env.NEXT_PUBLIC_BASE_PATH + "/runtime/science.js",
    ));
    const fail = (message: string) => {
      thread.terminate();
      worker = undefined;
      reject(Error(message));
    };
    const timer = setTimeout(
      () =>
        fail(
          "Calculation timed out. Check your connection or reduce the data size.",
        ),
      180000,
    );
    thread.onerror = () => {
      clearTimeout(timer);
      fail("Unable to start Python. Check your connection and retry.");
    };
    thread.onmessage = ({ data }) => {
      clearTimeout(timer);
      if (data.error) reject(Error(data.error));
      else resolve(new Response(data.result));
    };
    thread.postMessage({ path, data });
  });
}
