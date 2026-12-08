import React from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { LanguageSwitcher, useI18n } from '@/i18n';

export const Route = createFileRoute('/terms')({
  component: TermsPage,
});

function TermsPage() {
  const { t, tr } = useI18n();

  return (
    <div className="min-h-screen bg-primary text-main flex justify-center p-6">
      <div className="w-full max-w-[1600px] bg-[#0B1E33] border border-divider rounded-2xl p-6 md:p-10 shadow-2xl">
        <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-muted hover:text-[#24C4E8] transition-colors text-sm"
            >
              ← {t('legal.back')}
            </Link>
            <h1 className="text-2xl font-bold text-main">{t('legal.termsTitle')}</h1>
          </div>
          <LanguageSwitcher variant="compact" />
        </div>

        <div className="space-y-4 text-sm text-main leading-relaxed">
          <p className="text-muted">{t('legal.effectiveDate')}</p>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('1. Introduction and Acceptance', '1. Введение и принятие условий')}
            </h2>
            <p>
              {tr(
                '1.1. These Terms of Service govern the relationship between you and MyScreener (hereinafter the "Company", "we", "our") regarding your use of the MyScreener web application (hereinafter the "Service").',
                '1.1. Настоящие Условия использования регулируют отношения между вами и MyScreener (далее — «Компания», «мы», «наш») в связи с использованием веб-приложения MyScreener (далее — «Сервис»).',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '1.2. By using the Service, you confirm that you have read, understood, and accepted these Terms, as well as the Privacy Policy, Acceptable Use Policy, and Cookie Policy.',
                '1.2. Используя Сервис, вы подтверждаете, что ознакомились, поняли и приняли настоящие Условия, а также Политику конфиденциальности, Политику допустимого использования и Политику использования файлов cookie.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '1.3. If you do not agree with any provision of these Terms, you must stop using the Service.',
                '1.3. Если вы не согласны с каким-либо положением настоящих Условий, вы обязаны прекратить использование Сервиса.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '1.4. The Service is intended for individuals who are at least 18 years of age. By using the Service, you confirm that you meet this requirement.',
                '1.4. Сервис предназначен для лиц, достигших 18-летнего возраста. Используя Сервис, вы подтверждаете, что соответствуете данному требованию.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('2. Description of the Service', '2. Описание Сервиса')}
            </h2>
            <p>
              {tr(
                '2.1. MyScreener is a real-time multi-exchange order book screener and liquidity wall alerting platform. It aggregates data from cryptocurrency exchanges and provides visualizations, alerts, and analytical tools.',
                '2.1. MyScreener представляет собой мультибиржевой скринер стакана ордеров в реальном времени и платформу уведомлений о стенах ликвидности. Сервис собирает данные с различных криптовалютных бирж и предоставляет инструменты визуализации, оповещений и аналитики.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '2.2. The Service processes personal data in accordance with the Privacy Policy. The Service is not a banking or financial service.',
                '2.2. Сервис обрабатывает персональные данные в соответствии с Политикой конфиденциальности. Сервис не является банковской или финансовой услугой.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '2.3. We reserve the right to modify, update, or discontinue any part of the Service at any time without prior notice.',
                '2.3. Мы оставляем за собой право в любое время изменять, обновлять или прекращать работу любой части Сервиса без предварительного уведомления.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '2.4. MyScreener is an analytical tool only and does NOT provide financial, investment, or trading advice. All information is provided on an "as is" basis for informational purposes only.',
                '2.4. MyScreener является исключительно аналитическим инструментом и НЕ предоставляет финансовых, инвестиционных или торговых рекомендаций. Вся информация предоставляется по принципу «как есть» исключительно в информационных целях.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('3. User Account and Registration', '3. Учётная запись пользователя и регистрация')}
            </h2>
            <p>
              {tr(
                '3.1. Access to certain features of the Service requires creating an account.',
                '3.1. Для использования отдельных функций Сервиса требуется создание учётной записи.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '3.2. You agree to provide accurate, complete, and up-to-date information and to keep it current.',
                '3.2. Вы обязуетесь предоставлять точную, полную и актуальную информацию и своевременно её обновлять.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '3.3. You are responsible for maintaining the confidentiality of your credentials and for all activities carried out through your account. You must notify us immediately of any unauthorized use of your account or security breach.',
                '3.3. Вы несёте ответственность за сохранение конфиденциальности ваших учётных данных и за все действия, совершаемые с использованием вашей учётной записи. Вы обязаны незамедлительно уведомить нас о любом несанкционированном использовании вашей учётной записи или нарушении безопасности.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '3.4. We reserve the right to refuse account creation, suspend, or terminate an account at our sole discretion.',
                '3.4. Мы оставляем за собой право отказать в создании учётной записи, приостановить её действие или заблокировать её по своему усмотрению.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('4. Permitted Use', '4. Допустимое использование')}
            </h2>
            <p>
              {tr(
                '4.1. You agree to use the Service solely for lawful purposes in compliance with these Terms and the Acceptable Use Policy.',
                '4.1. Вы обязуетесь использовать Сервис исключительно в законных целях в соответствии с настоящими Условиями и Политикой допустимого использования.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '4.2. You agree to respect the rights of other users and not to disrupt the normal operation of the Service.',
                '4.2. Вы обязуетесь уважать права других пользователей и не нарушать нормальное функционирование Сервиса.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('5. Prohibited Activities', '5. Запрещённые действия')}
            </h2>
            <p>{tr('5.1. You are prohibited from:', '5.1. Запрещается:')}</p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li>
                {tr(
                  'attempting unauthorized access to systems, data, or other users’ accounts;',
                  'предпринимать попытки несанкционированного доступа к системам, данным или учётным записям других пользователей;',
                )}
              </li>
              <li>
                {tr(
                  'performing brute-force password attacks or attempting to bypass authentication;',
                  'осуществлять подбор паролей (brute force) или попытки обхода механизмов аутентификации;',
                )}
              </li>
              <li>
                {tr(
                  'conducting mass or automated data collection (scraping, crawling);',
                  'осуществлять массовый или автоматизированный сбор данных (scraping, crawling);',
                )}
              </li>
              <li>
                {tr(
                  'attempting to disrupt or overload the Service;',
                  'предпринимать попытки нарушения работы или перегрузки Сервиса;',
                )}
              </li>
              <li>
                {tr(
                  'distributing malicious code, viruses, or other harmful components;',
                  'распространять вредоносный код, вирусы или иные вредоносные компоненты;',
                )}
              </li>
              <li>
                {tr(
                  'abusing content, including posting unlawful, defamatory, or offensive material.',
                  'злоупотреблять контентом, включая размещение незаконных, клеветнических или оскорбительных материалов.',
                )}
              </li>
            </ul>
            <p className="mt-2">
              {tr(
                '5.2. In the event of such activities, we reserve the right, in accordance with Section 11 of these Terms, to immediately terminate your access without prior warning.',
                '5.2. В случае совершения подобных действий мы вправе в соответствии с разделом 11 настоящих Условий немедленно прекратить ваш доступ к Сервису без предварительного предупреждения.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('6. Intellectual Property', '6. Интеллектуальная собственность')}
            </h2>
            <p>
              {tr(
                '6.1. All rights associated with the Service, including software code, design, texts, graphics, logos, and trademarks, belong to the Company or its licensors.',
                '6.1. Все права, связанные с Сервисом, включая программный код, дизайн, тексты, графику, логотипы и товарные знаки, принадлежат Компании или её лицензиарам.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '6.2. By submitting content to us, you grant us a non-exclusive, worldwide, royalty-free license to use such content to the extent necessary to operate the Service.',
                '6.2. Предоставляя нам контент, вы предоставляете нам неисключительную, действующую по всему миру, безвозмездную лицензию на его использование в объёме, необходимом для функционирования Сервиса.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('7. Payments and Subscriptions', '7. Платежи и подписки')}
            </h2>
            <p>
              {tr(
                '7.1. Certain features of the Service may be paid. The terms for paid features are specified separately at the time of purchase.',
                '7.1. Отдельные функции Сервиса могут предоставляться на платной основе. Условия предоставления платных функций определяются отдельно в момент оформления покупки.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '7.2. Subscriptions renew automatically unless cancelled by you. All payments are non-refundable, except as required by applicable law.',
                '7.2. Подписки продлеваются автоматически, если вы не отмените их заранее. Все платежи возврату не подлежат, за исключением случаев, предусмотренных применимым законодательством.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('8. Disclaimer of Warranties', '8. Отказ от гарантий')}
            </h2>
            <p>
              {tr(
                '8.1. The Service is provided "as is" without any warranties, express or implied, including warranties of merchantability, fitness for a particular purpose, or non-infringement.',
                '8.1. Сервис предоставляется по принципу «как есть» без каких-либо явных или подразумеваемых гарантий, включая гарантии товарной пригодности, соответствия определённой цели или отсутствия нарушений прав третьих лиц.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '8.2. We do not guarantee that the Service will be uninterrupted, error-free, or completely secure.',
                '8.2. Мы не гарантируем, что Сервис будет работать бесперебойно, без ошибок или будет полностью защищён от угроз.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('9. Limitation of Liability', '9. Ограничение ответственности')}
            </h2>
            <p>
              {tr(
                '9.1. To the maximum extent permitted by law, the Company shall not be liable for any indirect, incidental, special, or consequential damages, including loss of profits, data, or goodwill.',
                '9.1. В максимальной степени, допускаемой применимым законодательством, Компания не несёт ответственности за какие-либо косвенные, случайные, фактические или последующие убытки, включая упущенную выгоду, потерю данных или деловой репутации.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '9.2. The Company’s aggregate liability shall not exceed the total amount paid by you during the preceding 12 months.',
                '9.2. Совокупная ответственность Компании не может превышать сумму, уплаченную вами за Сервис в течение последних 12 месяцев.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('10. Indemnification', '10. Возмещение убытков')}
            </h2>
            <p>
              {tr(
                '10.1. You agree to indemnify and hold harmless the Company, its officers, employees, and agents from any claims, damages, or expenses, including reasonable legal fees, arising from your breach of these Terms or improper use of the Service.',
                '10.1. Вы обязуетесь возместить убытки и оградить Компанию, её руководителей, сотрудников и агентов от любых претензий, убытков или расходов, включая разумные расходы на юридическую помощь, возникших вследствие нарушения вами настоящих Условий или ненадлежащего использования Сервиса.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('11. Termination and Suspension', '11. Прекращение доступа и блокировка')}
            </h2>
            <p>
              {tr(
                '11.1. We reserve the right at any time, without stating a reason and without prior notice, to terminate or suspend your access to the Service if we reasonably believe you have breached these Terms or engaged in prohibited activities.',
                '11.1. Мы оставляем за собой право в любое время, без объяснения причин и без предварительного уведомления прекратить или заблокировать ваш доступ к Сервису, если у нас есть разумные основания полагать, что вы нарушили настоящие Условия или совершили недопустимые действия.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '11.2. Without limitation, we reserve the right to immediately terminate access without notice in cases of unauthorized access attempts, brute-force attacks, mass data scraping, attempts to disrupt the Service, or distribution of malicious code.',
                '11.2. Без ограничения вышесказанного мы вправе немедленно и без предупреждения прекратить доступ в следующих случаях: попытки несанкционированного доступа, атаки методом подбора паролей (brute force), массовый сбор данных, попытки нарушения работы Сервиса или распространение вредоносного кода.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '11.3. We reserve the right to retain all logs and evidence related to such activities—including IP addresses, timestamps, and technical data—and to provide them to law enforcement authorities or use them for legal proceedings.',
                '11.3. Мы вправе сохранять все журналы событий и доказательства, связанные с подобными действиями, включая IP-адреса, временные метки и технические данные, а также передавать их правоохранительным органам или использовать для защиты наших прав в судебном порядке.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '11.4. Upon termination, those provisions of these Terms that by their nature are intended to survive termination shall remain in full force and effect.',
                '11.4. В случае прекращения доступа положения настоящих Условий, которые по своей природе должны сохранять силу после прекращения отношений, продолжают действовать.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr(
                '12. Changes to the Service or Terms',
                '12. Изменения в Сервисе или Условиях',
              )}
            </h2>
            <p>
              {tr(
                '12.1. We may modify these Terms at any time. Changes take effect upon publication.',
                '12.1. Мы вправе изменять настоящие Условия в любое время. Изменения вступают в силу с момента их публикации.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '12.2. Continued use of the Service after changes are published constitutes your acceptance of the updated Terms.',
                '12.2. Продолжение использования Сервиса после внесения изменений означает ваше согласие с обновлённой редакцией Условий.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr(
                '13. Governing Law and Dispute Resolution',
                '13. Применимое право и разрешение споров',
              )}
            </h2>
            <p>
              {tr(
                '13.1. These Terms are governed by the laws of the Republic of Armenia.',
                '13.1. Настоящие Условия регулируются законодательством Республики Армения.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '13.2. Disputes arising out of these Terms shall be resolved through negotiations, and if no agreement is reached, in the courts of the Republic of Armenia.',
                '13.2. Споры, возникающие из настоящих Условий, разрешаются путём переговоров, а при недостижении согласия — в судах Республики Армения.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('14. Contact Information', '14. Контактная информация')}
            </h2>
            <p>
              {tr(
                'If you have any questions regarding these Terms, please contact us at:',
                'По всем вопросам, касающимся настоящих Условий, обращайтесь по адресу:',
              )}
              <br />
              <a
                href="mailto:support@myscreener.com"
                className="text-[#24C4E8] hover:underline font-medium"
              >
                support@myscreener.com
              </a>
            </p>
          </section>

          <p className="text-muted text-xs mt-8 border-t border-divider pt-4">
            {tr(
              'By clicking "I Agree" or continuing to use the Service, you confirm that you have read, understood, and agree to these Terms of Service.',
              'Нажимая «Согласен» или продолжая использовать Сервис, вы подтверждаете, что ознакомились, поняли и принимаете настоящие Условия использования.',
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
