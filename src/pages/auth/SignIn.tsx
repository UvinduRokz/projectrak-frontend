import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Lock, Mail, Key } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import type { LoginDto, EmployeeLoginDto } from "@/shared/types/dto";
import { Formik, Form, FormikHelpers } from "formik";
import * as Yup from "yup";

interface SignInProps {
  onSwitchToSignUp: () => void;
  onSuccess: () => void;
}

interface FormValues {
  username: string;
  password: string;
  email: string;
  passkey: string;
}

const SignIn: React.FC<SignInProps> = ({ onSwitchToSignUp, onSuccess }) => {
  const [activeTab, setActiveTab] = useState<"admin" | "employee">("admin");
  const [serverError, setServerError] = useState<string | null>(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  const validationSchema = Yup.object<FormValues>({
    username: Yup.string().when([], {
      is: () => activeTab === "admin",
      then: (sch) => sch.required("Username is required"),
      otherwise: (sch) => sch.notRequired(),
    }),
    password: Yup.string().when([], {
      is: () => activeTab === "admin",
      then: (sch) => sch.required("Password is required"),
      otherwise: (sch) => sch.notRequired(),
    }),
    email: Yup.string()
      .email("Invalid email")
      .when([], {
        is: () => activeTab === "employee",
        then: (sch) => sch.required("Email is required"),
        otherwise: (sch) => sch.notRequired(),
      }),
    passkey: Yup.string().when([], {
      is: () => activeTab === "employee",
      then: (sch) => sch.required("Passkey is required"),
      otherwise: (sch) => sch.notRequired(),
    }),
  });

  const initialValues: FormValues = {
    username: "",
    password: "",
    email: "",
    passkey: "",
  };

  const handleSubmit = async (
    values: FormValues,
    { setSubmitting }: FormikHelpers<FormValues>
  ) => {
    setServerError(null);
    setSubmitting(true);

    const dto: LoginDto | EmployeeLoginDto =
      activeTab === "admin"
        ? { username: values.username, password: values.password }
        : { email: values.email, passkey: values.passkey };

    const { success, message } = await login(dto);
    setSubmitting(false);

    if (success) {
      onSuccess();
    } else {
      setServerError(message || "Login failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 fade-in">
      <div className="w-full max-w-md">
        <Card className="card-gradient border-border/50">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
              Welcome to projecTraK
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Sign in to your account
            </CardDescription>
          </CardHeader>
          <CardContent>
            {serverError && (
              <div className="mb-4 text-red-500 text-center">{serverError}</div>
            )}

            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                setActiveTab(v as "admin" | "employee");
                setServerError(null);
              }}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 bg-muted">
                <TabsTrigger
                  value="admin"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  Admin
                </TabsTrigger>
                <TabsTrigger
                  value="employee"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  Employee
                </TabsTrigger>
              </TabsList>

              <Formik
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
              >
                {({
                  values,
                  errors,
                  touched,
                  handleChange,
                  handleBlur,
                  isSubmitting,
                }) => (
                  <Form className="space-y-4 mt-6">
                    {/* Admin Tab */}
                    <TabsContent value="admin" className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="username" className="text-foreground">
                          Username
                        </Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <Input
                            id="username"
                            name="username"
                            placeholder="Enter your username"
                            value={values.username}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            className="pl-10 bg-muted border-border"
                          />
                        </div>
                        {touched.username && errors.username && (
                          <div className="text-red-500 text-sm mt-1">
                            {errors.username}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="password" className="text-foreground">
                          Password
                        </Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <Input
                            id="password"
                            name="password"
                            type="password"
                            placeholder="Enter your password"
                            value={values.password}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            className="pl-10 bg-muted border-border"
                          />
                        </div>
                        {touched.password && errors.password && (
                          <div className="text-red-500 text-sm mt-1">
                            {errors.password}
                          </div>
                        )}
                      </div>

                      <div className="text-right">
                        <Button
                          variant="link"
                          className="text-primary p-0 h-auto"
                          onClick={() => navigate("/under-construction")}
                        >
                          Forgot your password?
                        </Button>
                      </div>
                    </TabsContent>

                    {/* Employee Tab */}
                    <TabsContent value="employee" className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="email" className="text-foreground">
                          Email
                        </Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="Enter your email"
                            value={values.email}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            className="pl-10 bg-muted border-border"
                          />
                        </div>
                        {touched.email && errors.email && (
                          <div className="text-red-500 text-sm mt-1">
                            {errors.email}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="passkey" className="text-foreground">
                          Project Passkey
                        </Label>
                        <div className="relative">
                          <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                          <Input
                            id="passkey"
                            name="passkey"
                            type="password"
                            placeholder="Enter project passkey"
                            value={values.passkey}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            className="pl-10 bg-muted border-border"
                          />
                        </div>
                        {touched.passkey && errors.passkey && (
                          <div className="text-red-500 text-sm mt-1">
                            {errors.passkey}
                          </div>
                        )}
                      </div>
                    </TabsContent>

                    {/* Submit */}
                    <Button
                      type="submit"
                      className="w-full"
                      variant="glow"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Signing in..." : "Sign In"}
                    </Button>
                  </Form>
                )}
              </Formik>
            </Tabs>

            <div className="mt-6 text-center">
              <span className="text-muted-foreground">
                Don't have an account?{" "}
              </span>
              <Button
                variant="link"
                onClick={onSwitchToSignUp}
                className="text-primary p-0 h-auto"
              >
                Sign up
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SignIn;
