import { Sidebar } from "./sidebar";

interface DashboardLayoutProps {
  children: React.ReactNode;
};

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  return (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen">
      <Sidebar />
      <div className="lg:pl-[300px]">
        <main className="bg-white min-h-screen p-6 md:p-8 lg:p-10 lg:rounded-tl-3xl shadow-sm">
          {children}
        </main>
      </div>
    </div>
  );
};
 
export default DashboardLayout;
