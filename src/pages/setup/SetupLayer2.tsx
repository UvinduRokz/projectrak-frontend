import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  ChevronDown, 
  Plus, 
  Wand2, 
  Clock, 
  Users, 
  Target,
  Code,
  Bug,
  Palette,
  FileText
} from 'lucide-react';

interface SetupLayer2Props {
  onBack: () => void;
  onComplete: () => void;
}

const SetupLayer2: React.FC<SetupLayer2Props> = ({ onBack, onComplete }) => {
  const [selectedVersion, setSelectedVersion] = useState('v2.1.0');
  const [isLoading, setIsLoading] = useState(false);

  // Mock data
  const versions = ['v2.1.0', 'v2.0.5', 'v2.2.0'];
  
  const taskCategories = [
    {
      id: 'development',
      name: 'Development',
      icon: Code,
      color: 'bg-primary',
      tasks: [
        {
          id: 'dev-1',
          title: 'Implement user authentication',
          estimatedTime: '8h',
          assignees: ['john.doe'],
          subtasks: [
            { id: 'dev-1-1', title: 'Set up JWT middleware', timeEstimate: '2h' },
            { id: 'dev-1-2', title: 'Create login/logout endpoints', timeEstimate: '3h' },
            { id: 'dev-1-3', title: 'Implement password hashing', timeEstimate: '2h' },
            { id: 'dev-1-4', title: 'Add session management', timeEstimate: '1h' }
          ]
        },
        {
          id: 'dev-2',
          title: 'Database schema design',
          estimatedTime: '6h',
          assignees: ['jane.smith'],
          subtasks: [
            { id: 'dev-2-1', title: 'Design user tables', timeEstimate: '2h' },
            { id: 'dev-2-2', title: 'Create migration scripts', timeEstimate: '2h' },
            { id: 'dev-2-3', title: 'Set up relationships', timeEstimate: '2h' }
          ]
        }
      ]
    },
    {
      id: 'bugs',
      name: 'Bug Fixes',
      icon: Bug,
      color: 'bg-destructive',
      tasks: [
        {
          id: 'bug-1',
          title: 'Fix memory leak in data processing',
          estimatedTime: '4h',
          assignees: ['mike.johnson'],
          subtasks: [
            { id: 'bug-1-1', title: 'Identify memory leak source', timeEstimate: '2h' },
            { id: 'bug-1-2', title: 'Implement fix', timeEstimate: '1h' },
            { id: 'bug-1-3', title: 'Test and verify', timeEstimate: '1h' }
          ]
        }
      ]
    },
    {
      id: 'ui',
      name: 'UI Enhancements',
      icon: Palette,
      color: 'bg-info',
      tasks: [
        {
          id: 'ui-1',
          title: 'Responsive design improvements',
          estimatedTime: '12h',
          assignees: ['sarah.wilson'],
          subtasks: [
            { id: 'ui-1-1', title: 'Mobile breakpoint fixes', timeEstimate: '4h' },
            { id: 'ui-1-2', title: 'Tablet layout optimization', timeEstimate: '4h' },
            { id: 'ui-1-3', title: 'Cross-browser testing', timeEstimate: '4h' }
          ]
        }
      ]
    },
    {
      id: 'docs',
      name: 'Documentation',
      icon: FileText,
      color: 'bg-success',
      tasks: [
        {
          id: 'doc-1',
          title: 'API documentation update',
          estimatedTime: '3h',
          assignees: [],
          subtasks: [
            { id: 'doc-1-1', title: 'Document new endpoints', timeEstimate: '2h' },
            { id: 'doc-1-2', title: 'Update examples', timeEstimate: '1h' }
          ]
        }
      ]
    }
  ];

  const availableUsers = [
    { id: 'john.doe', name: 'John Doe', role: 'Frontend Developer' },
    { id: 'jane.smith', name: 'Jane Smith', role: 'Backend Developer' },
    { id: 'mike.johnson', name: 'Mike Johnson', role: 'DevOps Engineer' },
    { id: 'sarah.wilson', name: 'Sarah Wilson', role: 'UI/UX Designer' },
    { id: 'alex.brown', name: 'Alex Brown', role: 'QA Engineer' }
  ];

  const totalTasks = taskCategories.reduce((sum, category) => sum + category.tasks.length, 0);
  const assignedTasks = taskCategories.reduce((sum, category) => 
    sum + category.tasks.filter(task => task.assignees.length > 0).length, 0);
  const setupProgress = (assignedTasks / totalTasks) * 100;

  const totalEstimatedTime = taskCategories.reduce((sum, category) => 
    sum + category.tasks.reduce((taskSum, task) => 
      taskSum + parseInt(task.estimatedTime.replace('h', '')), 0), 0);

  const handleAutoGenerate = () => {
    console.log('Auto-generating tasks...');
    // In real app, this would trigger AI task generation
  };

  const handleAssignUser = (taskId: string, userId: string) => {
    console.log(`Assigning user ${userId} to task ${taskId}`);
    // In real app, this would update the task assignments
  };

  const handleCompleteSetup = async () => {
    setIsLoading(true);
    try {
      // Simulate API call to save setup
      await new Promise(resolve => setTimeout(resolve, 2000));
      onComplete();
    } catch (error) {
      console.error('Setup completion failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 fade-in">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Task Configuration</h1>
            <p className="text-muted-foreground">Configure tasks and assignments for your project version</p>
          </div>
          <div className="flex space-x-3">
            <Select value={selectedVersion} onValueChange={setSelectedVersion}>
              <SelectTrigger className="w-32 bg-muted border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {versions.map(version => (
                  <SelectItem key={version} value={version}>{version}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="hero" onClick={handleAutoGenerate}>
              <Wand2 className="h-4 w-4 mr-2" />
              Auto-generate Tasks
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Task Categories - Left Side */}
          <div className="lg:col-span-3 space-y-6">
            {taskCategories.map((category) => (
              <Card key={category.id} className="card-gradient border-border/50">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full ${category.color} flex items-center justify-center`}>
                        <category.icon className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <CardTitle className="text-foreground">{category.name}</CardTitle>
                        <CardDescription>{category.tasks.length} tasks</CardDescription>
                      </div>
                    </div>
                    <Badge variant="secondary">
                      {category.tasks.reduce((sum, task) => sum + parseInt(task.estimatedTime.replace('h', '')), 0)}h total
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {category.tasks.map((task) => (
                    <Collapsible key={task.id}>
                      <CollapsibleTrigger className="w-full">
                        <Card className="bg-muted/30 border-border/30 hover:border-primary/50 transition-colors">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                <div className="text-left">
                                  <h4 className="font-medium text-foreground">{task.title}</h4>
                                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                    <Clock className="h-3 w-3" />
                                    <span>{task.estimatedTime}</span>
                                    <Users className="h-3 w-3 ml-2" />
                                    <span>{task.assignees.length} assigned</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Select
                                  value={task.assignees[0] || ''}
                                  onValueChange={(userId) => handleAssignUser(task.id, userId)}
                                >
                                  <SelectTrigger className="w-40 bg-background border-border">
                                    <SelectValue placeholder="Assign user" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {availableUsers.map(user => (
                                      <SelectItem key={user.id} value={user.id}>
                                        {user.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </CardHeader>
                        </Card>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="mt-2 ml-6">
                        <div className="space-y-2">
                          <h5 className="text-sm font-medium text-muted-foreground">Subtasks:</h5>
                          {task.subtasks.map((subtask) => (
                            <div key={subtask.id} className="flex items-center justify-between p-2 bg-muted/20 rounded-md">
                              <span className="text-sm text-foreground">{subtask.title}</span>
                              <span className="text-xs text-muted-foreground">{subtask.timeEstimate}</span>
                            </div>
                          ))}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Summary Panel - Right Side */}
          <div className="space-y-6">
            {/* Setup Progress */}
            <Card className="card-gradient border-border/50">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center space-x-2">
                  <Target className="h-5 w-5 text-primary" />
                  <span>Setup Progress</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-foreground">{Math.round(setupProgress)}%</div>
                  <div className="text-sm text-muted-foreground">Tasks Assigned</div>
                </div>
                <Progress value={setupProgress} className="h-2" />
                <div className="text-sm text-muted-foreground">
                  {assignedTasks} of {totalTasks} tasks have assignees
                </div>
              </CardContent>
            </Card>

            {/* Time Distribution */}
            <Card className="card-gradient border-border/50">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center space-x-2">
                  <Clock className="h-5 w-5 text-primary" />
                  <span>Time Distribution</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-center">
                  <div className="text-2xl font-bold text-foreground">{totalEstimatedTime}h</div>
                  <div className="text-sm text-muted-foreground">Total Estimated Time</div>
                </div>
                {taskCategories.map((category) => {
                  const categoryTime = category.tasks.reduce((sum, task) => 
                    sum + parseInt(task.estimatedTime.replace('h', '')), 0);
                  const percentage = (categoryTime / totalEstimatedTime) * 100;
                  
                  return (
                    <div key={category.id} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-foreground">{category.name}</span>
                        <span className="text-muted-foreground">{categoryTime}h</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${category.color}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Available Users */}
            <Card className="card-gradient border-border/50">
              <CardHeader>
                <CardTitle className="text-foreground flex items-center space-x-2">
                  <Users className="h-5 w-5 text-primary" />
                  <span>Available Users</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {availableUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-2 bg-muted/30 rounded-md">
                    <div>
                      <div className="text-sm font-medium text-foreground">{user.name}</div>
                      <div className="text-xs text-muted-foreground">{user.role}</div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button variant="glow" className="w-full" size="lg" onClick={handleCompleteSetup} disabled={isLoading}>
                {isLoading ? 'Completing Setup...' : 'Complete Setup'}
              </Button>
              <Button variant="dark" className="w-full" onClick={onBack}>
                Back to Project Setup
              </Button>
            </div>
          </div>
        </div>

        {/* Floating Add Task Button */}
        <Button 
          variant="hero" 
          size="lg" 
          className="fixed bottom-6 right-6 rounded-full shadow-xl"
        >
          <Plus className="h-5 w-5 mr-2" />
          New Task
        </Button>
      </div>
    </div>
  );
};

export default SetupLayer2;