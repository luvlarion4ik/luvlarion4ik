// Fictional monthly examples. Check amounts are in RUB, even when displayed in a different currency.
export const scenarios = {
  "salon": {
    leads: 200, lost: 20, closePct: 50, check: 2400, marginPct: 50,
    ru: [
      "Почему клиенты салона не записываются повторно",
      "Из 200 клиентов, которым пора вернуться, 20 не получили предложение выбрать дату. Допустим, половина из них записалась бы снова.",
      "На месяц разделите клиентов с согласием на напоминания на две группы. Одной предложите дату сразу после визита. Сравните доли повторных визитов, которые состоялись.",
    ],
    en: [
      "Why salon clients miss their next appointment",
      "Of 200 clients due back, 20 received no invitation to rebook. Suppose half would have returned.",
      "For one month, split clients who opted into reminders into two groups. Offer one group a date at checkout. Compare the share who actually return.",
    ],
  },
  "barbershop": {
    leads: 100, lost: 10, closePct: 60, check: 1500, marginPct: 50,
    ru: [
      "Сколько стоят пустые окна в барбершопе",
      "За месяц из 100 записей 10 отменили в день визита. Предположим, что 6 из 10 окон можно заполнить из листа ожидания.",
      "Запишите время отмены и длительность услуги. Предложите освободившееся окно тем, кто просил более раннюю запись. Считайте только оплаченные визиты на это время.",
    ],
    en: [
      "What empty slots cost a barbershop",
      "Of 100 bookings this month, 10 were cancelled on the day. Assume a waiting list could fill 6 of those 10 slots.",
      "Log the cancellation time and service duration. Offer the slot to customers who asked for an earlier appointment. Count only paid visits in that slot.",
    ],
  },
  "dentistry": {
    leads: 300, lost: 15, closePct: 40, check: 5000, marginPct: 60,
    ru: [
      "Сколько записей теряет стоматология на звонках",
      "Из 300 обращений 15 остались без обратного звонка. Если 40% привели бы к визиту, это шесть оплаченных приёмов.",
      "Сверьте пропущенные вызовы с журналом записи. Исключите повторные звонки и тех, кто записался через сайт. Сравните результат при разном времени обратного звонка.",
    ],
    en: [
      "Missed calls at a dental practice",
      "Of 300 enquiries, 15 got no callback. A 40% conversion rate would mean six paid appointments.",
      "Match missed calls to bookings. Remove repeat calls and people who booked online. Compare attendance by callback delay.",
    ],
  },
  "psychologist": {
    leads: 40, lost: 4, closePct: 50, check: 4000, marginPct: 80,
    ru: [
      "Как оценить отмены консультаций у психолога",
      "Из 40 назначенных консультаций 4 отменили без оплаты. Допустим, два свободных часа удалось бы предложить другим клиентам.",
      "Зафиксируйте только время отмены и то, состоялась ли другая оплаченная встреча. Исключите переносы и оплаченные отмены. Имена и содержание бесед для расчёта не нужны.",
    ],
    en: [
      "Estimating cancelled therapy sessions",
      "Of 40 scheduled sessions, 4 were cancelled without payment. Suppose two of those hours could have been filled.",
      "Record only when the cancellation came in and whether someone else paid for that time. Exclude rescheduled sessions and paid cancellations. Leave out names and session notes.",
    ],
  },
  "coffee-shop": {
    leads: 1000, lost: 40, closePct: 50, check: 300, marginPct: 50,
    ru: [
      "Сколько стоит очередь в кофейне",
      "За месяц 40 из 1 000 посетителей ушли из очереди. Если половина из них купила бы кофе, это 20 дополнительных чеков.",
      "Две недели считайте ушедших из очереди по утрам. Во вторую неделю предложите предзаказ. Сравните долю ушедших в одинаковые часы и вычтите расходы на дополнительную смену.",
    ],
    en: [
      "What a queue costs a coffee shop",
      "Of 1,000 visitors this month, 40 left the queue. If half would have bought coffee, that is 20 additional orders.",
      "Count morning walkaways for two weeks. Offer pre-orders in week two. Compare walkaway rates during the same hours and deduct any extra staffing costs.",
    ],
  },
  "restaurant": {
    leads: 200, lost: 4, closePct: 100, check: 3000, marginPct: 50,
    ru: [
      "Сколько ресторан теряет на отменённых бронях",
      "Из 200 броней отменили 12. Другие гости заняли 8 столов. Верхняя граница оценки — 4 оставшихся стола при полной загрузке.",
      "Сверьте брони с чеками по времени и номеру стола. Исключите повторно занятые столы. Если удаётся заполнить только половину оставшихся окон, замените 100% на 50%.",
    ],
    en: [
      "What cancelled reservations cost a restaurant",
      "Of 200 reservations, 12 were cancelled. Other guests filled 8 tables. Replacing all 4 remaining bookings gives an upper limit.",
      "Match reservations to receipts by time and table number. Exclude tables filled by other diners. If only half the remaining slots could be filled, change 100% to 50%.",
    ],
  },
  "fitness-club": {
    leads: 200, lost: 30, closePct: 20, check: 8000, marginPct: 50,
    ru: [
      "Почему после пробной тренировки не покупают абонемент",
      "Из 200 гостей пробной тренировки 30 не получили предложение по абонементу. Пусть каждый пятый согласился бы.",
      "Сравните покупки за семь дней после пробной тренировки. Одной группе предложите расписание и тариф сразу, другой — на следующий день.",
    ],
    en: [
      "From gym trials to memberships",
      "Of 200 trial visitors, 30 received no membership offer. Assume one in five would have joined.",
      "Track purchases in the seven days after a trial. Offer one group the schedule and fee immediately and the other the next day.",
    ],
  },
  "renovation": {
    leads: 50, lost: 10, closePct: 20, check: 250000, marginPct: 20,
    ru: [
      "Почему сметы на ремонт не доходят до договора",
      "По 10 из 50 смет не уточнили решение заказчика. Предположим, два проекта ещё можно было взять в работу.",
      "Через три дня после сметы уточните, что мешает начать. Разделите ответы по цене, срокам и составу работ. Проверьте, есть ли свободная бригада.",
    ],
    en: [
      "When renovation quotes stall",
      "Of 50 quotes, 10 had no follow-up. Assume two projects could still have gone ahead.",
      "Three days after the quote, ask what is holding up the decision. Group replies by price, timing and scope. Check crew availability.",
    ],
  },
  "custom-furniture": {
    leads: 80, lost: 16, closePct: 25, check: 120000, marginPct: 30,
    ru: [
      "Почему заказы на кухни не доходят до замера",
      "Из 80 запросов на кухню 16 остались без даты замера. Допустим, каждый четвёртый мог закончиться заказом.",
      "Предложите два времени замера после согласования эскиза. Посчитайте подписанные договоры по этой группе через месяц. Повторные версии одного эскиза объедините.",
    ],
    en: [
      "From kitchen enquiry to home measurement",
      "Of 80 kitchen enquiries, 16 never got a measuring appointment. Assume one in four could have become an order.",
      "Offer two measuring slots once the sketch is approved. Count signed orders in that group after a month. Merge revisions of the same sketch.",
    ],
  },
  "car-service": {
    leads: 150, lost: 12, closePct: 50, check: 10000, marginPct: 35,
    ru: [
      "Сколько стоит простой поста в автосервисе",
      "На 150 заявок пришлось 12 отказов из-за отсутствия деталей. Пусть шесть машин удалось бы принять при заказе запчастей заранее.",
      "Сравните две недели по одной услуге. Во вторую неделю проверяйте наличие деталей за сутки до записи. Считайте часы пустого поста и закрытые заказ-наряды.",
    ],
    en: [
      "When missing parts leave a workshop bay idle",
      "Of 150 requests, 12 were turned away for lack of parts. Assume ordering ahead could have saved six jobs.",
      "Compare two weeks for one service. In week two, check stock a day before each booking. Count idle bay hours and completed jobs.",
    ],
  },
  "online-school": {
    leads: 500, lost: 50, closePct: 10, check: 18000, marginPct: 60,
    ru: [
      "Где онлайн-школа теряет оплаты за курс",
      "Из 500 участников вебинара 50 не получили ссылку на курс. При конверсии 10% это пять возможных продаж.",
      "Проверьте доставку писем и срок действия ссылки. Через неделю сравните оплаты тех, кому отправили ссылку повторно, с результатом предыдущего вебинара.",
    ],
    en: [
      "Missed course sales after a webinar",
      "Of 500 webinar attendees, 50 never got the course link. A 10% conversion rate would mean five sales.",
      "Check email delivery and link expiry. After a week, compare purchases after resending the link with the previous webinar.",
    ],
  },
  "tutor": {
    leads: 50, lost: 5, closePct: 60, check: 2000, marginPct: 90,
    ru: [
      "Как репетитору оценить пропущенные уроки",
      "Из 50 уроков пять отменили без оплаты. Допустим, три можно было провести в другое свободное время.",
      "Предложите два запасных окна на той же неделе. Отметьте перенесённые и оплаченные занятия отдельно, чтобы не посчитать урок дважды.",
    ],
    en: [
      "Estimating missed tutoring lessons",
      "Of 50 lessons, five were cancelled without payment. Assume three could have been rescheduled in free slots.",
      "Offer two alternative times in the same week. Mark moved and paid lessons separately to avoid counting the same class twice.",
    ],
  },
  "online-store": {
    leads: 800, lost: 80, closePct: 25, check: 3500, marginPct: 40,
    ru: [
      "Сколько заказов теряется на оплате в интернет-магазине",
      "Из 800 заказов 80 остались без оплаты после ошибки. Пусть каждый четвёртый покупатель завершил бы заказ со второй попытки.",
      "Сгруппируйте попытки по номеру заказа. Исключите заказы, оплаченные позже. Проверьте, сколько оставшихся покупателей прошли оплату другим способом.",
    ],
    en: [
      "Lost orders at online checkout",
      "Of 800 orders, 80 remained unpaid after an error. Suppose one in four shoppers would have completed a second attempt.",
      "Group attempts by order number. Exclude orders paid later. Check how many remaining shoppers could pay with another method.",
    ],
  },
  "cleaning": {
    leads: 120, lost: 24, closePct: 25, check: 5000, marginPct: 30,
    ru: [
      "Почему заявки на уборку остаются без расчёта",
      "Из 120 запросов на уборку 24 остались без цены из-за нехватки данных. Предположим, шесть привели бы к заказу.",
      "Запросите площадь, тип уборки и удобную дату в одной форме. Сравните долю заявок, по которым удалось дать цену в тот же день.",
    ],
    en: [
      "Why cleaning enquiries go unquoted",
      "Of 120 requests, 24 lacked the details needed for a quote. Suppose six would have become bookings.",
      "Ask for floor area, cleaning type and a preferred date in one form. Compare the share of requests quoted the same day.",
    ],
  },
};
