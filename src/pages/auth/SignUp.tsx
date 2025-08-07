import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Building, User, FileText, Upload, Link2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface SignUpProps {
  onSwitchToSignIn: () => void;
  onSuccess: () => void;
}

const SignUp: React.FC<SignUpProps> = ({ onSwitchToSignIn, onSuccess }) => {
  const [formData, setFormData] = useState({
    company_name: '',
    company_domain: '',
    company_passkey: '',
    username: '',
    email: '',
    password: '',
    api_endpoint: '',
    json_file: null as File | null
  });
  const [isLoading, setIsLoading] = useState(false);
  const [dataSourceTab, setDataSourceTab] = useState('api');
  
  const { login } = useAuth();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFormData(prev => ({
      ...prev,
      json_file: file
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock successful registration
      const mockUser = {
        id: '1',
        email: formData.email,
        username: formData.username,
        role: 'admin' as const,
        company_id: 'company-1'
      };
      
      login('mock-token', mockUser);
      onSuccess();
    } catch (error) {
      console.error('Registration failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 fade-in">
      <div className="w-full max-w-2xl">
        <Card className="card-gradient border-border/50">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
              Join projecTraK
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Create your company account and start managing projects
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Company Information */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Building className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-semibold text-foreground">Company Information</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="company_name" className="text-foreground">Company Name</Label>
                    <Input
                      id="company_name"
                      name="company_name"
                      type="text"
                      placeholder="Enter company name"
                      value={formData.company_name}
                      onChange={handleInputChange}
                      className="bg-muted border-border"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="company_domain" className="text-foreground">Company Domain</Label>
                    <Input
                      id="company_domain"
                      name="company_domain"
                      type="text"
                      placeholder="company.com"
                      value={formData.company_domain}
                      onChange={handleInputChange}
                      className="bg-muted border-border"
                      required
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="company_passkey" className="text-foreground">Company Passkey</Label>
                  <Input
                    id="company_passkey"
                    name="company_passkey"
                    type="password"
                    placeholder="Create a secure passkey for employees"
                    value={formData.company_passkey}
                    onChange={handleInputChange}
                    className="bg-muted border-border"
                    required
                  />
                </div>
              </div>

              <Separator className="bg-border" />

              {/* Admin Account */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <User className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-semibold text-foreground">Admin Account</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="username" className="text-foreground">Username</Label>
                    <Input
                      id="username"
                      name="username"
                      type="text"
                      placeholder="Enter username"
                      value={formData.username}
                      onChange={handleInputChange}
                      className="bg-muted border-border"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-foreground">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="admin@company.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="bg-muted border-border"
                      required
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-foreground">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Create a secure password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className="bg-muted border-border"
                    required
                  />
                </div>
              </div>

              <Separator className="bg-border" />

              {/* User Data Source */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <FileText className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-semibold text-foreground">User Data Source</h3>
                </div>
                
                <Tabs value={dataSourceTab} onValueChange={setDataSourceTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-muted">
                    <TabsTrigger value="api" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                      <Link2 className="h-4 w-4 mr-2" />
                      API Endpoint
                    </TabsTrigger>
                    <TabsTrigger value="file" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                      <Upload className="h-4 w-4 mr-2" />
                      JSON File
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="api" className="space-y-2 mt-4">
                    <Label htmlFor="api_endpoint" className="text-foreground">API Endpoint URL</Label>
                    <Input
                      id="api_endpoint"
                      name="api_endpoint"
                      type="url"
                      placeholder="https://api.company.com/users"
                      value={formData.api_endpoint}
                      onChange={handleInputChange}
                      className="bg-muted border-border"
                    />
                  </TabsContent>
                  
                  <TabsContent value="file" className="space-y-2 mt-4">
                    <Label htmlFor="json_file" className="text-foreground">Upload JSON File</Label>
                    <Input
                      id="json_file"
                      name="json_file"
                      type="file"
                      accept=".json"
                      onChange={handleFileChange}
                      className="bg-muted border-border file:bg-primary file:text-primary-foreground file:border-0 file:rounded-md file:px-3 file:py-1"
                    />
                  </TabsContent>
                </Tabs>
              </div>
              
              <Button 
                type="submit" 
                className="w-full" 
                variant="glow"
                size="lg"
                disabled={isLoading}
              >
                {isLoading ? 'Creating Account...' : 'Create Account'}
              </Button>
            </form>
            
            <div className="mt-6 text-center">
              <span className="text-muted-foreground">Already have an account? </span>
              <Button 
                variant="link" 
                onClick={onSwitchToSignIn}
                className="text-primary p-0 h-auto"
              >
                Sign in
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SignUp;