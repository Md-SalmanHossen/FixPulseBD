// Demo data. Built by running the real business rules with a moved clock,
// so every booking has a correct history, invoice and timestamps.
import * as L from "./logic";
import type { Actor } from "./logic";
import { clock, emptyDb, uuid, type MockDb, type UserRow } from "./store";

export const DEMO_ACCOUNTS = [
  { role: "CUSTOMER", name: "Rina Akter", email: "rina@example.com", password: "Rina@12345" },
  { role: "TECHNICIAN", name: "Raju Ahmed", email: "tech@fixpulse.com", password: "Tech@12345" },
  { role: "STAFF", name: "Rana Mia", email: "staff@fixpulse.com", password: "Staff@12345" },
  { role: "ADMIN", name: "Nusrat Jahan", email: "admin@fixpulse.com", password: "Admin@12345" },
] as const;

const CATEGORIES = [
  ["Mobile Phone", "Smartphones and feature phones"],
  ["Laptop", "Laptops and notebooks"],
  ["Desktop", "Desktop computers"],
  ["Television", "LED, LCD and smart TVs"],
  ["Tablet", "Tablets and iPads"],
  ["Home Appliance", "Microwave, refrigerator, washing machine"],
] as const;

export function buildSeed(): MockDb {
  const db = emptyDb();
  const base = Date.now();
  const at = (daysAgo: number, hour = 11, min = 0) => {
    const d = new Date(base - daysAgo * 86400000);
    d.setHours(hour, min, 0, 0);
    clock.set(d.getTime());
  };
  const dateIn = (days: number) => {
    const d = new Date(clock.now().getTime() + days * 86400000);
    return d.toISOString().slice(0, 10);
  };

  at(40);
  CATEGORIES.forEach(([name, description]) =>
    db.categories.push({ id: uuid(), name, description, createdAt: clock.now().toISOString() }),
  );
  const cat = (name: string) => db.categories.find((c) => c.name === name)!.id;

  const mkUser = (name: string, email: string, password: string, role: UserRow["role"], phone: string, address: string | null = null) => {
    const u = L.register(db, { name, email, password, phone, address });
    u.role = role;
    return { id: u.id, role } as Actor;
  };

  const admin = mkUser("Nusrat Jahan", "admin@fixpulse.com", "Admin@12345", "ADMIN", "01710000001");
  const raju = mkUser("Raju Ahmed", "tech@fixpulse.com", "Tech@12345", "TECHNICIAN", "01710000002");
  const tanvir = mkUser("Tanvir Hasan", "tanvir@fixpulse.com", "Tech@12345", "TECHNICIAN", "01710000003");
  const rana = mkUser("Rana Mia", "staff@fixpulse.com", "Staff@12345", "STAFF", "01710000004");
  const sohel = mkUser("Sohel Rana", "sohel@fixpulse.com", "Staff@12345", "STAFF", "01710000005");
  at(30);
  const rina = mkUser("Rina Akter", "rina@example.com", "Rina@12345", "CUSTOMER", "01811111111", "House 12, Road 5, Mirpur 10, Dhaka");
  const arif = mkUser("Arif Chowdhury", "arif.c@example.com", "Arif@12345", "CUSTOMER", "01922222222", "Flat 4B, Sector 7, Uttara, Dhaka");
  const mahin = mkUser("Mahin Rahman", "mahin@example.com", "Mahin@12345", "CUSTOMER", "01633333333", "Road 27, Dhanmondi, Dhaka");
  const sadia = mkUser("Sadia Karim", "sadia@example.com", "Sadia@12345", "CUSTOMER", "01544444444", "Block C, Bashundhara R/A, Dhaka");

  type Spec = {
    who: Actor;
    category: string;
    brand: string;
    model: string;
    problem: string;
    start: number; // days ago
    stopAt:
      | "PENDING" | "PICKUP_ASSIGNED" | "DEVICE_COLLECTED" | "DIAGNOSING" | "AWAITING_APPROVAL"
      | "APPROVED" | "REPAIRING" | "REPAIRED" | "DELIVERY_ASSIGNED" | "COMPLETED" | "ESTIMATE_REJECTED" | "CANCELLED";
    reject?: boolean;
    tech?: Actor;
    pickupStaff?: Actor;
    deliveryStaff?: Actor;
    pickupOnTheWay?: boolean;
    outForDelivery?: boolean;
    diagnosis?: [findings: string, repair: string, cost: number, days: number];
    progress?: string[];
    approveNote?: string;
    paidMethod?: "CASH" | "MOBILE_BANKING" | "CARD";
    review?: [rating: number, comment: string, status: "PENDING" | "APPROVED" | "HIDDEN"];
    cancelReason?: string;
  };

  const run = (s: Spec) => {
    const order = ["PENDING", "PICKUP_ASSIGNED", "DEVICE_COLLECTED", "DIAGNOSING", "AWAITING_APPROVAL", "APPROVED", "REPAIRING", "REPAIRED", "DELIVERY_ASSIGNED", "COMPLETED"];
    let day = s.start;
    const step = (hours: number) => {
      day -= hours / 24;
      clock.set(Math.min(base - day * 86400000, base - 60000));
    };
    clock.set(base - s.start * 86400000);
    const b = L.createBooking(db, s.who, {
      categoryId: cat(s.category),
      brand: s.brand,
      model: s.model,
      problemDescription: s.problem,
      pickupAddress: db.users.find((u) => u.id === s.who.id)!.address ?? "Dhaka",
      preferredPickupDate: dateIn(1),
    });
    const target = s.stopAt === "ESTIMATE_REJECTED" ? "AWAITING_APPROVAL" : s.stopAt;
    const reach = (st: string) => s.stopAt !== "CANCELLED" && order.indexOf(target) >= order.indexOf(st);

    if (s.stopAt === "CANCELLED") {
      step(5);
      L.cancelBooking(db, s.who, b.id, { reason: s.cancelReason ?? "Fixed it myself" });
      return b;
    }
    const pickupStaff = s.pickupStaff ?? rana;
    if (reach("PICKUP_ASSIGNED")) {
      step(3);
      const p = L.assignPickup(db, admin, { bookingId: b.id, staffId: pickupStaff.id });
      if (s.pickupOnTheWay || reach("DEVICE_COLLECTED")) {
        step(18);
        L.setPickupStatus(db, pickupStaff, p.id, { status: "ON_THE_WAY", note: "Leaving the office now" });
      }
      if (reach("DEVICE_COLLECTED")) {
        step(1);
        L.collectPickup(db, pickupStaff, p.id, { note: "Device sealed in a tagged bag" });
      }
    }
    const tech = s.tech ?? raju;
    if (reach("DIAGNOSING")) {
      step(2);
      L.assignTechnician(db, admin, b.id, { technicianId: tech.id });
    }
    if (reach("AWAITING_APPROVAL") && s.diagnosis) {
      step(20);
      const [findings, repairDescription, estimatedCost, estimatedDurationDays] = s.diagnosis;
      const d = L.submitDiagnosis(db, tech, { bookingId: b.id, findings, repairDescription, estimatedCost, estimatedDurationDays });
      if (s.reject) {
        step(5);
        L.respondToDiagnosis(db, s.who, d.id, { decision: "REJECT", note: "Too expensive for this device. Please return it." });
      } else if (reach("APPROVED")) {
        step(4);
        L.respondToDiagnosis(db, s.who, d.id, { decision: "APPROVE", note: s.approveNote ?? "Please go ahead" });
      }
    }
    if (reach("REPAIRING")) {
      step(3);
      const r = L.startRepair(db, tech, { bookingId: b.id });
      (s.progress ?? []).forEach((note) => {
        step(7);
        L.addRepairProgress(db, tech, r.id, { note });
      });
      if (reach("REPAIRED")) {
        step(12);
        L.completeRepair(db, tech, r.id, { note: "Tested for 2 hours, all working" });
      }
    }
    const deliveryStaff = s.deliveryStaff ?? rana;
    if (reach("DELIVERY_ASSIGNED")) {
      step(5);
      const d = L.assignDelivery(db, admin, { bookingId: b.id, staffId: deliveryStaff.id });
      if (s.outForDelivery || reach("COMPLETED")) {
        step(16);
        L.setDeliveryStatus(db, deliveryStaff, d.id, { status: "OUT_FOR_DELIVERY" });
      }
      if (reach("COMPLETED")) {
        step(1);
        const inv = db.invoices.find((i) => i.bookingId === b.id);
        if (inv) L.recordPayment(db, deliveryStaff, inv.id, { paymentMethod: s.paidMethod ?? "CASH" });
        step(0.2);
        L.confirmDelivery(db, deliveryStaff, d.id, { note: "Handed to customer" });
        if (s.review) {
          step(6);
          const rv = L.createReview(db, s.who, { bookingId: b.id, rating: s.review[0], comment: s.review[1] });
          if (s.review[2] !== "PENDING") {
            step(4);
            L.moderateReview(db, admin, rv.id, { status: s.review[2] });
          }
        }
      }
    }
    return b;
  };

  /* Rina's bookings: the customer demo account */
  run({
    who: rina, category: "Television", brand: "Walton", model: "WD43-RS 43\"", start: 26, stopAt: "COMPLETED",
    problem: "Picture goes dark after a few minutes but the sound keeps playing.",
    diagnosis: ["Two LED backlight strips have burnt out", "Replace the backlight strip set and check the power board", 3200, 2],
    progress: ["Old strips removed, new set fitted"], paidMethod: "MOBILE_BANKING",
    review: [5, "They showed me the burnt strips on the call before fixing anything. The price did not change at all.", "APPROVED"],
  });
  run({
    who: rina, category: "Mobile Phone", brand: "Samsung", model: "Galaxy A54", start: 6, stopAt: "REPAIRING",
    problem: "Screen cracked after a fall and touch does not work on the bottom half.",
    diagnosis: ["Display panel cracked, digitizer damaged along the bottom edge", "Replace the AMOLED display assembly with a genuine Samsung part", 7800, 2],
    progress: ["Genuine display assembly received from supplier", "Old panel removed, frame cleaned and checked"],
  });
  run({
    who: rina, category: "Laptop", brand: "Dell", model: "Inspiron 15 3520", start: 3, stopAt: "AWAITING_APPROVAL",
    problem: "Laptop does not boot. The screen stays black and the fan spins for a few seconds.",
    diagnosis: ["The SSD has failed and is not detected in BIOS. RAM and motherboard pass all tests.", "Replace the 512 GB NVMe SSD and reinstall Windows with drivers. Your files cannot be recovered from the old drive.", 4500, 3],
  });
  run({
    who: rina, category: "Home Appliance", brand: "Walton", model: "Microwave WMWO-X20", start: 0.2, stopAt: "PENDING",
    problem: "Turntable spins and the light is on, but the food does not heat at all.",
  });

  /* Other customers: fill the staff, technician and admin queues */
  run({ who: arif, category: "Laptop", brand: "HP", model: "Pavilion 15", start: 0.6, stopAt: "PENDING", problem: "Laptop does not turn on after a power surge last night." });
  run({ who: mahin, category: "Mobile Phone", brand: "Apple", model: "iPhone 13", start: 1.5, stopAt: "PICKUP_ASSIGNED", pickupOnTheWay: true, problem: "Battery drains from full to zero in about three hours." });
  run({ who: sadia, category: "Tablet", brand: "Lenovo", model: "Tab M10 Plus", start: 2, stopAt: "PICKUP_ASSIGNED", pickupStaff: rana, problem: "Charging port is loose and the tablet charges only at an angle." });
  run({ who: sadia, category: "Desktop", brand: "Lenovo", model: "ThinkCentre M70", start: 3, stopAt: "DEVICE_COLLECTED", problem: "PC restarts by itself every 10–15 minutes, more often under load." });
  run({
    who: arif, category: "Home Appliance", brand: "Samsung", model: "Refrigerator RT28", start: 4, stopAt: "DIAGNOSING", tech: raju,
    problem: "Fridge section is not cooling, freezer works normally. Clicking sound every few minutes.",
  });
  run({
    who: mahin, category: "Laptop", brand: "Asus", model: "Vivobook 15 X1504", start: 5, stopAt: "APPROVED", tech: raju,
    problem: "Keyboard keys E, R and T stopped working after a tea spill.",
    diagnosis: ["Liquid damage on the keyboard membrane. Motherboard is clean.", "Replace the keyboard and clean the chassis", 2900, 1],
  });
  run({
    who: sadia, category: "Mobile Phone", brand: "Oppo", model: "A78", start: 7, stopAt: "REPAIRED", tech: tanvir,
    problem: "Phone is stuck on the logo screen after a system update.",
    diagnosis: ["Corrupted system partition after a failed update", "Flash the official firmware and restore settings", 1500, 1],
    progress: ["Firmware downloaded and verified"],
  });
  run({
    who: arif, category: "Television", brand: "Sony", model: "Bravia KD-50X75K", start: 9, stopAt: "DELIVERY_ASSIGNED", tech: raju, outForDelivery: true,
    problem: "No picture, standby light blinks red six times.",
    diagnosis: ["Main board power supply section has a shorted capacitor", "Replace the faulty capacitors on the main board", 5200, 3],
    progress: ["Capacitors replaced", "TV ran for 4 hours without fault"],
  });
  run({
    who: mahin, category: "Tablet", brand: "Apple", model: "iPad 9th gen", start: 11, stopAt: "ESTIMATE_REJECTED", tech: tanvir, reject: true,
    problem: "Touch screen responds in random places by itself.",
    diagnosis: ["Digitizer is faulty and the LCD has pressure marks", "Replace the full display assembly", 14500, 4],
  });
  run({
    who: sadia, category: "Laptop", brand: "HP", model: "EliteBook 840 G6", start: 20, stopAt: "COMPLETED", tech: raju, paidMethod: "CARD",
    problem: "Hinge broke on the left side and the screen wobbles.",
    diagnosis: ["Left hinge snapped and the hinge mount is cracked", "Replace both hinges and repair the mount", 3800, 2],
    review: [5, "Picked up from home and delivered back in three days. The video call to see the broken hinge was a nice touch.", "APPROVED"],
  });
  run({
    who: arif, category: "Mobile Phone", brand: "Xiaomi", model: "Redmi Note 12", start: 16, stopAt: "COMPLETED", tech: tanvir, deliveryStaff: sohel,
    problem: "Speaker sound is very low and crackles during calls.",
    diagnosis: ["Loudspeaker membrane damaged", "Replace the loudspeaker module", 1200, 1],
    review: [4, "Good work and fair price. Pickup was one day later than I asked for.", "APPROVED"],
  });
  run({
    who: mahin, category: "Laptop", brand: "Acer", model: "Aspire 7", start: 13, stopAt: "COMPLETED", tech: raju,
    problem: "Overheats and shuts down while gaming.",
    diagnosis: ["Thermal paste dried out and the fan is clogged with dust", "Clean the cooling system and replace thermal paste", 1800, 1],
    review: [5, "Temperatures dropped by 20 degrees. Very clear about what they were going to do.", "PENDING"],
  });
  run({ who: arif, category: "Desktop", brand: "Walton", model: "Karnaphuli PC", start: 8, stopAt: "CANCELLED", problem: "Monitor shows no signal when the PC starts.", cancelReason: "Found a loose cable, it works now" });

  clock.set(null);
  return db;
}
