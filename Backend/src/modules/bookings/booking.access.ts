
import type { Prisma } from "../../generated/prisma/client.js";
import type { Role } from "../../generated/prisma/enums.js";

export interface CurrentUser {
  id: string;
  role: Role;
}

export function bookingAccessFilter(user: CurrentUser): Prisma.BookingWhereInput {
  switch (user.role) {
    case "ADMIN":
      return {};
    case "CUSTOMER":
      return { customerId: user.id };
    case "TECHNICIAN":
      return { technicianId: user.id };
    case "STAFF":
      return { OR: [{ pickup: { staffId: user.id } }, { delivery: { staffId: user.id } }] };
  }
}