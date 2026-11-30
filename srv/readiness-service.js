import cds from "@sap/cds";

export default class ReadinessService extends cds.ApplicationService {
  init() {
    // Name of the signed-in user, from the mock users in package.json (cds.requires.auth.users)
    this.on("currentUser", (req) => ({
      id: req.user.id,
      firstName: req.user.attr.firstName ?? null,
      lastName: req.user.attr.lastName ?? null,
    }));
    return super.init();
  }
}
