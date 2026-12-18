import AppError from "../utils/AppError.js";

export function validate(schema, source = "body") {
  return (request, _response, next) => {
    const result = schema.safeParse(request[source]);

    if (!result.success) {
      const errors = Object.fromEntries(
        result.error.issues.map((issue) => [
          issue.path.join(".") || source,
          issue.message,
        ]),
      );
      return next(new AppError("Validation failed.", 400, errors));
    }

    request.validated ??= {};
    request.validated[source] = result.data;
    return next();
  };
}
