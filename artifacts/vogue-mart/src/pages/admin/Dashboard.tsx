import { Link } from 'wouter';
import { useGetAdminDashboard, useGetSalesAnalytics } from '@workspace/api-client-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { DollarSign, ShoppingCart, Users, Package, AlertTriangle, Clock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  confirmed: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  packed: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  shipped: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
  delivered: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  cancelled: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export default function Dashboard() {
  const { data: dashboard, isLoading } = useGetAdminDashboard();
  const { data: salesData } = useGetSalesAnalytics();

  if (isLoading) {
    return (
      <AdminLayout>
        <Skeleton className="h-10 w-48 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </AdminLayout>
    );
  }

  if (!dashboard) {
    return (
      <AdminLayout>
        <div className="text-center py-16">
          <p className="text-muted-foreground">Failed to load dashboard data</p>
        </div>
      </AdminLayout>
    );
  }

  const statCards = [
    {
      title: 'Total Revenue',
      value: `$${dashboard.totalRevenue.toFixed(2)}`,
      icon: DollarSign,
      color: 'text-green-600',
    },
    {
      title: "Today's Sales",
      value: `$${dashboard.todayRevenue.toFixed(2)}`,
      icon: DollarSign,
      color: 'text-blue-600',
    },
    {
      title: 'Total Orders',
      value: dashboard.totalOrders,
      icon: ShoppingCart,
      color: 'text-purple-600',
    },
    {
      title: 'Customers',
      value: dashboard.totalCustomers,
      icon: Users,
      color: 'text-indigo-600',
    },
    {
      title: 'Products',
      value: dashboard.totalProducts,
      icon: Package,
      color: 'text-gray-600',
    },
    {
      title: 'Low Stock',
      value: dashboard.lowStockCount,
      icon: AlertTriangle,
      color: 'text-orange-600',
    },
    {
      title: 'Pending Orders',
      value: dashboard.pendingOrders,
      icon: Clock,
      color: 'text-yellow-600',
    },
  ];

  return (
    <AdminLayout>
      <h1 className="font-display text-4xl font-bold mb-8">Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="bg-card border border-card-border p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">{stat.title}</p>
                <Icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <p className="text-3xl font-bold">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-8 mb-8">
        {/* Sales Chart */}
        {salesData && salesData.length > 0 && (
          <div className="bg-card border border-card-border p-6">
            <h2 className="font-display text-xl font-bold mb-6">Monthly Sales</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Category Breakdown */}
        {dashboard.categoryBreakdown && dashboard.categoryBreakdown.length > 0 && (
          <div className="bg-card border border-card-border p-6">
            <h2 className="font-display text-xl font-bold mb-6">Category Breakdown</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dashboard.categoryBreakdown}
                  dataKey="revenue"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {dashboard.categoryBreakdown.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Recent Orders */}
      <div className="bg-card border border-card-border p-6 mb-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-display text-xl font-bold">Recent Orders</h2>
          <Link href="/admin/orders" className="text-sm text-primary hover:underline">
            View All
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b text-left text-sm">
                <th className="pb-3 font-semibold">Order ID</th>
                <th className="pb-3 font-semibold">Customer</th>
                <th className="pb-3 font-semibold">Date</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {dashboard.recentOrders.slice(0, 5).map((order) => (
                <tr key={order.id} className="border-b last:border-0">
                  <td className="py-3">
                    <Link href={`/admin/orders`} className="text-primary hover:underline">
                      #{order.id}
                    </Link>
                  </td>
                  <td className="py-3">{order.userName || 'N/A'}</td>
                  <td className="py-3 text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3">
                    <Badge className={statusColors[order.status]}>{order.status}</Badge>
                  </td>
                  <td className="py-3 text-right font-semibold">${order.totalPrice.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Products */}
      <div className="bg-card border border-card-border p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-display text-xl font-bold">Top Products</h2>
          <Link href="/admin/products" className="text-sm text-primary hover:underline">
            View All
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {dashboard.topProducts.slice(0, 4).map((product) => (
            <div key={product.id} className="border border-card-border p-4">
              <div className="aspect-square bg-secondary mb-2">
                {product.primaryImage ? (
                  <img src={product.primaryImage} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                    No Image
                  </div>
                )}
              </div>
              <h3 className="font-semibold text-sm line-clamp-2 mb-1">{product.name}</h3>
              <p className="text-sm text-primary font-semibold">${product.price.toFixed(2)}</p>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
