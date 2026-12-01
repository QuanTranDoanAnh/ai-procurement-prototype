// The exception channel to the owning function (simulated). In the real solution the request
// would go to the function's task channel; here it is only recorded in the exception register,
// which the inbox of slice S3 reads. Returns a record that says it was simulated.
export function sendToFunction(request) {
  return { channel: "exception-channel", simulated: true, requestNumber: request.requestNumber, function: request.function_code };
}
