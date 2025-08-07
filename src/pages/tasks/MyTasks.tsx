import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  Search, 
  Filter, 
  Clock, 
  Calendar, 
  ChevronDown,
  Play,
  Pause,
  CheckCircle,
  Circle,
  AlertTriangle,
  Target
} from 'lucide-react';

const MyTasks: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  // Mock task data
  const taskStats = [
    { title: 'Total Tasks', value: '24', icon: Target, color: 'text-primary' },
    { title: 'In Progress', value: '8', icon: Play, color: 'text-info' },
    { title: 'Completed', value: '12', icon: CheckCircle, color: 'text-success' },
    { title: 'Overdue', value: '2', icon: AlertTriangle, color: 'text-destructive' }
  ];

  const tasks = [
    {
      id: '1',
      title: 'Implement user authentication system',
      description: 'Create secure login/logout functionality with JWT tokens',
      status: 'in_progress',
      priority: 'high',
      project: 'E-commerce Platform',
      version: 'v2.1.0',
      dueDate: '2024-02-15',
      remainingTime: '4h 30m',
      progress: 65,
      subtasks: [
        { id: '1-1', title: 'Set up JWT middleware', completed: true, timeEstimate: '2h' },
        { id: '1-2', title: 'Create login form', completed: true, timeEstimate: '1h 30m' },
        { id: '1-3', title: 'Implement password validation', completed: false, timeEstimate: '1h' },
        { id: '1-4', title: 'Add logout functionality', completed: false, timeEstimate: '30m' }
      ]
    },
    {
      id: '2',
      title: 'Fix mobile responsive issues',
      description: 'Resolve layout problems on tablet and mobile devices',
      status: 'pending',
      priority: 'medium',
      project: 'Mobile App Redesign',
      version: 'v1.2.0',
      dueDate: '2024-02-20',
      remainingTime: '6h',
      progress: 0,
      subtasks: [
        { id: '2-1', title: 'Audit current responsive breakpoints', completed: false, timeEstimate: '2h' },
        { id: '2-2', title: 'Fix tablet layout issues', completed: false, timeEstimate: '2h' },
        { id: '2-3', title: 'Test on various devices', completed: false, timeEstimate: '2h' }
      ]
    },
    {
      id: '3',
      title: 'Database optimization',
      description: 'Optimize slow queries and add proper indexing',
      status: 'completed',
      priority: 'high',
      project: 'API Integration',
      version: 'v1.0.5',
      dueDate: '2024-02-10',
      remainingTime: '0h',
      progress: 100,
      subtasks: [
        { id: '3-1', title: 'Identify slow queries', completed: true, timeEstimate: '3h' },
        { id: '3-2', title: 'Add database indexes', completed: true, timeEstimate: '2h' },
        { id: '3-3', title: 'Performance testing', completed: true, timeEstimate: '2h' }
      ]
    }
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-destructive text-destructive-foreground';
      case 'high': return 'bg-warning text-warning-foreground';
      case 'medium': return 'bg-info text-info-foreground';
      case 'low': return 'bg-muted text-muted-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-success text-success-foreground';
      case 'in_progress': return 'bg-primary text-primary-foreground';
      case 'in_review': return 'bg-info text-info-foreground';
      case 'pending': return 'bg-muted text-muted-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (activeFilter !== 'all' && task.status !== activeFilter) return false;
    if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    console.log(`Toggling subtask ${subtaskId} in task ${taskId}`);
    // In real app, this would update the state
  };

  const handleTaskAction = (taskId: string, action: string) => {
    console.log(`Task ${taskId} action: ${action}`);
    // In real app, this would trigger API calls
  };

  return (
    <div className="p-6 space-y-6 fade-in max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">My Tasks</h1>
          <p className="text-muted-foreground">Track and manage your assigned tasks</p>
        </div>
        <div className="flex space-x-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-64 bg-muted border-border"
            />
          </div>
          <Button variant="dark" size="default">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {taskStats.map((stat, index) => (
          <Card key={index} className="card-gradient border-border/50 hover:border-primary/50 transition-colors">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter Tabs */}
      <Tabs value={activeFilter} onValueChange={setActiveFilter} className="w-full">
        <TabsList className="bg-muted">
          <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            All Tasks
          </TabsTrigger>
          <TabsTrigger value="pending" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Pending
          </TabsTrigger>
          <TabsTrigger value="in_progress" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            In Progress
          </TabsTrigger>
          <TabsTrigger value="in_review" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            In Review
          </TabsTrigger>
          <TabsTrigger value="completed" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Completed
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeFilter} className="mt-6">
          <div className="space-y-4">
            {filteredTasks.map((task) => (
              <Card key={task.id} className="card-gradient border-border/50 hover:border-primary/50 transition-colors">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <CardTitle className="text-foreground">{task.title}</CardTitle>
                      <div className="flex items-center space-x-2">
                        <Badge className={getPriorityColor(task.priority)}>
                          {task.priority}
                        </Badge>
                        <Badge className={getStatusColor(task.status)}>
                          {task.status.replace('_', ' ')}
                        </Badge>
                        <span className="text-sm text-muted-foreground">{task.project} • {task.version}</span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      {task.status === 'in_progress' && (
                        <Button
                          variant="dark"
                          size="sm"
                          onClick={() => handleTaskAction(task.id, 'pause')}
                        >
                          <Pause className="h-4 w-4" />
                        </Button>
                      )}
                      {task.status === 'pending' && (
                        <Button
                          variant="glow"
                          size="sm"
                          onClick={() => handleTaskAction(task.id, 'start')}
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                      )}
                      {task.status !== 'completed' && (
                        <Button
                          variant="hero"
                          size="sm"
                          onClick={() => handleTaskAction(task.id, 'complete')}
                        >
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-muted-foreground">{task.description}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Due: {task.dueDate}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Remaining: {task.remainingTime}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-muted-foreground">{task.progress}% complete</span>
                    </div>
                  </div>
                  
                  <Progress value={task.progress} className="h-2" />
                  
                  {/* Subtasks */}
                  <Collapsible>
                    <CollapsibleTrigger className="flex items-center space-x-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                      <ChevronDown className="h-4 w-4" />
                      <span>Subtasks ({task.subtasks.filter(st => st.completed).length}/{task.subtasks.length})</span>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-3 space-y-2">
                      {task.subtasks.map((subtask) => (
                        <div key={subtask.id} className="flex items-center justify-between p-2 bg-muted/30 rounded-md">
                          <div className="flex items-center space-x-3">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                              onClick={() => toggleSubtask(task.id, subtask.id)}
                            >
                              {subtask.completed ? (
                                <CheckCircle className="h-4 w-4 text-success" />
                              ) : (
                                <Circle className="h-4 w-4 text-muted-foreground" />
                              )}
                            </Button>
                            <span className={`text-sm ${subtask.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                              {subtask.title}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground">{subtask.timeEstimate}</span>
                        </div>
                      ))}
                    </CollapsibleContent>
                  </Collapsible>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default MyTasks;