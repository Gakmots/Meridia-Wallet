export class AddressFlaggedError extends Error {
  name = "AddressFlaggedError";

  constructor(address) {
    super("This address has been flagged as high-risk.");
    this.address = address;
  }
}
