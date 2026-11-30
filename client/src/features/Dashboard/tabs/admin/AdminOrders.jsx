import React, { useEffect, useState } from "react";
import adminApis from "../../../../api/adminApis";
import DynamicTable from "../../DynamicTable";
import ActionMenu from "../../ActionMenu";
import { FcCheckmark } from "react-icons/fc";
import { ImCross } from "react-icons/im";
import { useT } from "../../../../i18n";
export default function AdminOrders() {
  const t = useT();
  const openNewTab = (url) => {
    window.open(url, "_blank");
  };
  const [data, setData] = useState(null);

  const formatCell = (value) => {
    if (value === null || value === undefined || value === "") return "—";
    if (Array.isArray(value)) return value.length;
    if (typeof value === "object") {
      if (value.status) return value.status;
      return JSON.stringify(value);
    }
    return value;
  };

  useEffect(() => {
    (async () => {
      const res = await adminApis.getAllOrders();
      const rows = Array.isArray(res) ? res : res?.data || [];
      if (!rows.length) {
        setData({ columns: [], data: [] });
        return;
      }
      const columns = Object.keys(rows[0])
        .filter((key) => key !== "dob")
        .map((key) => ({
          key,
          label: key.charAt(0).toUpperCase() + key.slice(1),
          render: (row) =>
            typeof row[key] == "boolean" ? (
              row[key] == true ? (
                <div className="flex items-center justify-center">
                  <FcCheckmark size={"24px"} />
                </div>
              ) : (
                <div className="flex items-center justify-center">
                  <ImCross />
                </div>
              )
            ) : (
              formatCell(row[key])
            ),
          sortable: true,
        }));
      columns.push({
        key: "actions",
        label: "",
        render: (row) => (
          <ActionMenu
            actions={[
              {
                label: t("admin.orders.viewService"),
                onClick: () => openNewTab(`/service/${row.serviceId}`),
              },
              {
                label: t("admin.orders.viewTimeline"),
                onClick: () => openNewTab(`/timeline/${row.relatedId}`),
              },
            ]}
          />
        ),
      });
      setData({ columns, data: rows });
    })();
  }, [t]);

  return (
    <div>
      <h1 className="text-3xl antialiased mb-4">{t("home.orders")}</h1>
      {data ? (
        <DynamicTable columns={data.columns} data={data.data} />
      ) : (
        t("common.loading")
      )}
    </div>
  );
}
