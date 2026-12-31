import { useState } from "react";
import { Row, Sheet, Records, useData, request } from "../layout/Kit";
import { groups, modules } from "../layout/registry";

type User = Row & {
  phone?: string;
  email?: string;
  notes?: string;
  permissions_json: Record<string, boolean>;
};

export default function StaffRbacPanel() {
  const { data, bar, reload } = useData<{ staff: User[] }>("staff");
  const [active, set] = useState<User | null>(),
    [busy, save] = useState(false),
    [error, fail] = useState("");
  const keys = [...new Set([...modules.map((m) => m.permission), "cancel"])];
  const permissionGroups = groups.map((title, index) => ({
    title,
    permissions: keys.filter(key => (modules.find(module => module.permission === key)?.group ?? 0) === index),
  }));

  return (
    <div className="stack">
      <div className="line">
        {bar}
        <button
          className="primary"
          onClick={() => {
            fail("");
            set(null);
          }}
        >
          Add staff
        </button>
      </div>
      {data && (
        <Records
          rows={data.staff}
          cols={{
            full_name: "Name",
            staff_code: "Staff ID",
            username: "Username",
            phone: "Phone",
            email: "Email",
            role: "Role",
            status: "Status",
          }}
          select={(r) => {
            fail("");
            set(data.staff.find((s) => s.id === r.id));
          }}
        />
      )}
      {active !== undefined && (
        <Sheet
          title={active ? `Edit staff · ${active.full_name}` : "Add staff"}
          close={() => set(undefined)}
        >
          <form
            key={active ? `edit-${active.id}` : "new"}
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const form = new FormData(e.currentTarget);
              const details = Object.fromEntries(form) as Record<string, string>;
              if (active && !details.password) {
                delete details.password;
              }
              const permissions_json = {
                ...active?.permissions_json,
                ...Object.fromEntries(keys.map((k) => [k, form.has(k)])),
              };
              if (!confirm("Save access for " + details.full_name + "?"))
                return;
              save(true);
              fail("");
              try {
                await request(
                  "staff" + (active ? "/" + active.id : ""),
                  { ...details, permissions_json },
                  active ? "PUT" : "POST",
                );
                set(undefined);
                reload();
                window.dispatchEvent(new Event("staff-review"));
              } catch (e) {
                fail((e as Error).message);
              } finally {
                save(false);
              }
            }}
          >
            <label>
              Full name
              <input name="full_name" required type="text" defaultValue={active?.full_name} />
            </label>
            <label>
              Staff ID
              <input name="staff_code" required type="text" defaultValue={active?.staff_code} />
            </label>
            <label>
              Username
              <input name="username" required type="text" defaultValue={active?.username} />
            </label>
            <label>
              Phone number
              <input
                name="phone"
                type="tel"
                placeholder="e.g. +91 98765 43210"
                defaultValue={active?.phone || ""}
              />
            </label>
            <label>
              Email
              <input
                name="email"
                type="email"
                placeholder="staff@porunai.com"
                defaultValue={active?.email || ""}
              />
            </label>
            <label>
              Notes / Shift / Details
              <input
                name="notes"
                type="text"
                placeholder="Department, shift timing, emergency contact..."
                defaultValue={active?.notes || ""}
              />
            </label>
            <label>
              {active ? "New password (leave blank to keep current)" : "Password (min 12 chars)"}
              <input
                name="password"
                required={!active}
                type="password"
                minLength={12}
                placeholder={active ? "Leave blank to keep current password" : "Minimum 12 characters"}
              />
            </label>
            <label>
              Role
              <input name="role" required type="text" defaultValue={active?.role} />
            </label>
            <label>
              Status
              <select name="status" defaultValue={active?.status || "Active"}>
                <option>Active</option>
                <option>Suspended</option>
              </select>
            </label>
            <p>
              Super Admin has full access. Other roles use the selected
              permissions.
            </p>
            {permissionGroups.filter(group => group.permissions.length > 0).map(({ title, permissions }) => (
              <details className="adminPermissionGroup" key={title}>
                <summary>{title}</summary>
                <div className="adminPermissionFields">
                  {permissions.map(key => (
                    <label className="check" key={key}>
                      <input name={key} type="checkbox" defaultChecked={active?.permissions_json?.[key] === true} />
                      {key === "cancel" ? "Cancel bookings" : modules.find(module => module.permission === key)?.title || key}
                    </label>
                  ))}
                </div>
              </details>
            ))}
            {error && <p role="alert">{error}</p>}
            <div className="line">
              <button className="primary" disabled={busy}>
                Save access
              </button>
              {active && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    if (busy) return;
                    if (!confirm(`Delete staff member "${active.full_name}" (${active.staff_code}) permanently?`)) {
                      return;
                    }
                    save(true);
                    fail("");
                    try {
                      await request("staff/" + active.id, undefined, "DELETE");
                      set(undefined);
                      reload();
                      window.dispatchEvent(new Event("staff-review"));
                    } catch (e) {
                      fail((e as Error).message);
                    } finally {
                      save(false);
                    }
                  }}
                >
                  Delete staff
                </button>
              )}
            </div>
          </form>
        </Sheet>
      )}
    </div>
  );
}
