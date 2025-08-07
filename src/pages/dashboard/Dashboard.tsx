import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  Users, 
  CheckCircle, 
  AlertCircle, 
  TrendingUp,
  Download,
  FolderOpen,
  Clock,
  Target
} from 'lucide-react';

const Dashboard: React.FC = () => {
  // Mock data
  const stats = [
    { title: 'Active Projects', value: '12', icon: FolderOpen, trend: '+2 this week', color: 'text-primary' },
    { title: 'Team Members', value: '48', icon: Users, trend: '+5 this month', color: 'text-info' },
    { title: 'Completed Tasks', value: '156', icon: CheckCircle, trend: '+12 today', color: 'text-success' },
    { title: 'Pending Issues', value: '8', icon: AlertCircle, trend: '-3 this week', color: 'text-warning' }
  ];

  const recentProjects = [
    { name: 'E-commerce Platform', progress: 85, team: 8, status: 'In Progress' },
    { name: 'Mobile App Redesign', progress: 60, team: 5, status: 'In Progress' },
    { name: 'API Integration', progress: 100, team: 3, status: 'Completed' },
    { name: 'Security Audit', progress: 25, team: 4, status: 'Planning' }
  ];

  const versionTree = [
    { version: 'v2.1.0', status: 'current', progress: 75, tasks: 24, completed: 18 },
    { version: 'v2.0.5', status: 'completed', progress: 100, tasks: 32, completed: 32 },
    { version: 'v2.0.4', status: 'completed', progress: 100, tasks: 28, completed: 28 },
    { version: 'v2.2.0', status: 'planned', progress: 0, tasks: 16, completed: 0 }
  ];

  const taskDistribution = [
    { category: 'Development', count: 45, color: 'bg-primary' },
    { category: 'Testing', count: 23, color: 'bg-info' },
    { category: 'Bug Fixes', count: 12, color: 'bg-warning' },
    { category: 'Documentation', count: 8, color: 'bg-success' }
  ];

  return (
    <div className="p-6 space-y-6 fade-in max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's what's happening with your projects.</p>
        </div>
        <Button variant="hero" size="lg">
          <Download className="h-4 w-4 mr-2" />
          Generate Report
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={index} className="card-gradient border-border/50 hover:border-primary/50 transition-colors">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{stat.value}</div>
              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                <TrendingUp className="h-3 w-3" />
                <span>{stat.trend}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Recent Projects & Task Distribution */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent Projects */}
          <Card className="card-gradient border-border/50">
            <CardHeader>
              <CardTitle className="text-foreground">Recent Projects</CardTitle>
              <CardDescription>Latest project updates and progress</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentProjects.map((project, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium text-foreground">{project.name}</h4>
                    <div className="flex items-center space-x-2">
                      <Badge variant={project.status === 'Completed' ? 'default' : 'secondary'}>
                        {project.status}
                      </Badge>
                      <span className="text-sm text-muted-foreground">{project.team} members</span>
                    </div>
                  </div>
                  <Progress value={project.progress} className="h-2" />
                  <div className="text-sm text-muted-foreground">{project.progress}% complete</div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Task Distribution */}
          <Card className="card-gradient border-border/50">
            <CardHeader>
              <CardTitle className="text-foreground">Task Distribution</CardTitle>
              <CardDescription>Breakdown by category</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {taskDistribution.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${item.color}`} />
                    <span className="font-medium text-foreground">{item.category}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-muted-foreground">{item.count} tasks</span>
                    <div className="w-16 bg-muted rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${item.color}`}
                        style={{ width: `${(item.count / 88) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Version Tree & Analytics */}
        <div className="space-y-6">
          {/* Version Tree */}
          <Card className="card-gradient border-border/50">
            <CardHeader>
              <CardTitle className="text-foreground">Version Tree</CardTitle>
              <CardDescription>Release timeline and progress</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {versionTree.map((version, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${
                        version.status === 'current' ? 'bg-primary' :
                        version.status === 'completed' ? 'bg-success' : 'bg-muted-foreground'
                      }`} />
                      <span className="font-medium text-foreground">{version.version}</span>
                    </div>
                    <Badge variant={
                      version.status === 'current' ? 'default' :
                      version.status === 'completed' ? 'secondary' : 'outline'
                    }>
                      {version.status}
                    </Badge>
                  </div>
                  <Progress value={version.progress} className="h-1" />
                  <div className="text-xs text-muted-foreground">
                    {version.completed}/{version.tasks} tasks completed
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Project Analytics */}
          <Card className="card-gradient border-border/50">
            <CardHeader>
              <CardTitle className="text-foreground">Project Analytics</CardTitle>
              <CardDescription>Key performance indicators</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">On-time Delivery</span>
                  <span className="text-sm font-medium text-success">92%</span>
                </div>
                <Progress value={92} className="h-1" />
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Resource Allocation</span>
                  <span className="text-sm font-medium text-primary">78%</span>
                </div>
                <Progress value={78} className="h-1" />
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Team Productivity</span>
                  <span className="text-sm font-medium text-info">85%</span>
                </div>
                <Progress value={85} className="h-1" />
              </div>
              
              <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-border">
                <div className="text-center">
                  <div className="text-lg font-bold text-foreground">2.3</div>
                  <div className="text-xs text-muted-foreground">Avg. Sprint Velocity</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-foreground">4.2</div>
                  <div className="text-xs text-muted-foreground">Team Rating</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;