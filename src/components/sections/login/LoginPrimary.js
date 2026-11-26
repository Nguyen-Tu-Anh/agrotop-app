"use client";
import Link from "next/link";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { post } from "@/services/service";

const LoginPrimary = () => {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(''); setLoading(true);
    try {
      await post('/users/login', { userName: form.get('userName'), password: form.get('password') });
      router.push('/'); router.refresh();
    } catch (error) {
      setError(error.response?.data?.error || 'Không thể đăng nhập. Vui lòng thử lại.');
    } finally { setLoading(false); }
  };
  return (
    <div className="ltn__login-area pb-65">
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div className="section-title-area text-center">
              <h1 className="section-title">
                Đăng nhập tài khoản
              </h1>
              <p>
                Sử dụng tên đăng nhập và mật khẩu của bạn.
              </p>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-lg-6">
            <div className="account-login-inner">
              <form onSubmit={handleSubmit} className="ltn__form-box contact-form-box">
                <input type="text" name="userName" placeholder="Tên đăng nhập" aria-label="Tên đăng nhập" autoComplete="username" required />
                <input
                  type="password"
                  name="password"
                  placeholder="Mật khẩu"
                  aria-label="Mật khẩu"
                  autoComplete="current-password"
                  required
                />
                <div className="btn-wrapper mt-0">
                  <button
                    className="theme-btn-1 btn btn-block w-100"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? 'Đang đăng nhập...' : 'ĐĂNG NHẬP'}
                  </button>
                </div>
                {error && <p role="alert" className="mt-3 text-red-600">{error}</p>}
              </form>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="account-create text-center pt-50">
              <h4>Bạn chưa có tài khoản?</h4>
              <p>
                Đăng ký tài khoản để sử dụng website Agrotop.
              </p>
              <div className="btn-wrapper">
                <Link href="/register" className="theme-btn-1 btn black-btn">
                  TẠO TÀI KHOẢN
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPrimary;
