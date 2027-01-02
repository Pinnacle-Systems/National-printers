import { Bar, Doughnut, Line } from "react-chartjs-2";
import "./Dashboard.css";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  PieChart,
  Send,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import secureLocalStorage from "react-secure-storage";

import { Login } from "../../pages";
import { useGetEnquiryDashboardSummaryQuery } from "../../../redux/uniformService/EnquiryService";
import EnquiryDashboardModal from "./EnquiryDashboardModal";
export default function Form() {
  ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    LineElement,
    PointElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
  );

  const userId = secureLocalStorage.getItem(
    sessionStorage.getItem("sessionId") + "userId",
  );
  const branchId = secureLocalStorage.getItem(
    sessionStorage.getItem("sessionId") + "currentBranchId",
  );

  const [selectedCard, setSelectedCard] = useState(null);

  const { data: summaryData, isLoading: isSummaryLoading } =
    useGetEnquiryDashboardSummaryQuery(
      { params: { branchId } },
      { skip: !userId },
    );

  const summary = summaryData?.data || {
    total: 0,
    sent: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    converted: 0,
  };

  const barData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    datasets: [
      {
        label: "Revenue ($)",
        data: [12000, 19000, 3000, 5000, 2000, 3000],
        backgroundColor: "#5CB338",
      },
    ],
  };

  const lineData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    datasets: [
      {
        label: "Users",
        data: [50, 70, 80, 60, 90, 100],
        fill: false,
        borderColor: "#5CB338",
      },
    ],
  };

  // Dummy data for the table (e.g., top products)
  const dummyProducts = [
    { id: 1, name: "Product A", sales: 120 },
    { id: 2, name: "Product B", sales: 80 },
    { id: 3, name: "Product C", sales: 150 },
  ];

  //doughnut chart
  const [chatData] = useState({
    labels: ["Messages", "Users", "Active Chats", "Archived", "Pending"],
    datasets: [
      {
        data: [700, 150, 100, 300, 150],
        backgroundColor: [
          "#6366F1",
          "#22C55E",
          "#F97316",
          "#EC4899",
          "#8B5CF6",
        ],
        borderColor: ["#6366F1", "#22C55E", "#F97316", "#EC4899", "#8B5CF6"],
        borderWidth: 1,
      },
    ],
  });

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        display: true,
        labels: {
          boxWidth: 10,
          boxHeight: 5,
          padding: 12,
          font: {
            size: 10,
          },
        },
      },
      tooltip: {
        padding: 10,
        bodyFont: {
          size: 12,
        },
        titleFont: {
          size: 14,
        },
      },
    },
    cutout: "65%",
  };

  const data2 = {
    labels: ["Jan", "Feb", "Mar", "April", "May"],
    datasets: [
      {
        label: "Sales",
        data: [65, 59, 80, 81, 56],
        // backgroundColor: "#48BD16",
        backgroundColor: "#5DADE2",

        border: "none",
      },
    ],
  };

  const options2 = {
    indexAxis: "y",
    responsive: true,

    plugins: {
      legend: { display: true },
    },
    scales: {
      y: {
        categoryPercentage: 0.6,
        barPercentage: 0.8,
      },
    },
  };

  const cardsData = [
    {
      type: "total",
      label: "Total Enquiries",
      value: summary.total,
      logo: <FileText size={36} className="text-blue-500" />,
      borderColor: "border-l-4 border-l-blue-500",
      subtitle: "All recorded enquiries",
    },
    {
      type: "sent",
      label: "Sent for Approval",
      value: summary.sent,
      logo: <Send size={36} className="text-indigo-500" />,
      borderColor: "border-l-4 border-l-indigo-500",
      subtitle: "Layout approval sent",
    },
    {
      type: "pending",
      label: "Waiting for Approval",
      value: summary.pending,
      logo: <Clock size={36} className="text-amber-500" />,
      borderColor: "border-l-4 border-l-amber-500",
      subtitle: "Pending approval action",
    },
    {
      type: "approved",
      label: "Approved Enquiries",
      value: summary.approved,
      logo: <CheckCircle2 size={36} className="text-emerald-500" />,
      borderColor: "border-l-4 border-l-emerald-500",
      subtitle: "Layout approved",
    },
    {
      type: "rejected",
      label: "Rejected Enquiries",
      value: summary.rejected,
      logo: <XCircle size={36} className="text-rose-500" />,
      borderColor: "border-l-4 border-l-rose-500",
      subtitle: "Layout rejected",
    },
    {
      type: "converted",
      label: "Converted to Order",
      value: summary.converted,
      logo: <ShoppingBag size={36} className="text-purple-500" />,
      borderColor: "border-l-4 border-l-purple-500",
      subtitle: "Linked with Order Entry",
    },
  ];

  return (
    <>
      {userId ? (
        <>
          <div className="p-5 pt-2 h-full overflow-auto ">
            <header className="mb-6">
              <h4 className="text-2xl font-bold   text-gray-800">
                Organization Dashboard
              </h4>
            </header>

            {/* Cards Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {cardsData.map((card) => (
                <div
                  key={card.type}
                  onClick={() =>
                    setSelectedCard({ type: card.type, title: card.label })
                  }
                  className={`p-4 bg-white rounded-lg shadow ${card.borderColor} transition-transform transform hover:scale-105 cursor-pointer`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-600 truncate">
                        {card.label}
                      </p>
                      <h4 className="text-2xl font-bold text-gray-900 mt-1">
                        {isSummaryLoading ? "..." : card.value}
                      </h4>
                      <p className="mb-0 mt-1 text-[11px] text-gray-500 truncate">
                        {card.subtitle}
                      </p>
                    </div>
                    <div className="shrink-0">{card.logo}</div>
                  </div>
                </div>
              ))}
            </div>

            <EnquiryDashboardModal
              isOpen={Boolean(selectedCard)}
              onClose={() => setSelectedCard(null)}
              cardType={selectedCard?.type}
              cardTitle={selectedCard?.title}
              branchId={branchId}
            />

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-5">
              {/* Bar Chart - Monthly Revenue */}
              <div className="bg-white p-4 rounded-lg shadow">
                <h6 className="text-lg font-semibold mb-2">Monthly Revenue</h6>
                <Bar data={barData} className="mt-4" />
              </div>

              {/* Line Chart - User Growth */}
              <div className="bg-white p-4 rounded-lg shadow">
                <h6 className="text-lg font-semibold mb-2">Business Growth</h6>
                <Line data={lineData} className="mt-4" />
              </div>

              {/* Doughnut Chart - Chat Analytics */}
              <div className="bg-white p-4 rounded-lg shadow">
                <div className="flex items-center">
                  <PieChart className="w-6 h-6 text-indigo-600 mr-2" />
                  <h6 className="text-xl font-bold text-gray-800">
                    Chat Analytics
                  </h6>
                </div>
                <div className="mt-3">
                  <Doughnut data={chatData} options={options} />
                </div>
              </div>

              {/* Bar Chart - Monthly Sales */}
              <div className="bg-white p-4 rounded-lg shadow">
                <h6 className="text-lg font-semibold mb-2">Monthly Sales</h6>
                <Bar data={data2} options={options2} className="h-full mt-4" />
              </div>
            </div>

            {/* Table Section */}
            <div className="mt-6 bg-white p-4 rounded-lg shadow">
              <h5 className="text-lg font-semibold mb-2">Dashboard Overview</h5>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="text-left p-2 border-b">Orders Placed</th>
                    <th className="text-left p-2 border-b">Pending Quotes</th>
                    <th className="text-left p-2 border-b">
                      Deliveries Expected
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th className="text-left p-2 border-b">38 this month</th>
                    <th className="text-left p-2 border-b">5</th>
                    <th className="text-left p-2 border-b">8</th>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <Login />
        </>
      )}
    </>
  );
}
